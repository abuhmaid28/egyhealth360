import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import test from 'node:test';
import * as db from '../../packages/db/dist/index.js';
import { createCareJourneyGuardPersistence } from '../../packages/db/dist/care-journey-guard.js';
import { isolatedPharmacy, pharmacyCounts, pharmacyReject, prescriptionBody } from '../support/pharmacy.mjs';
import { observeApplicabilityQueries, signal, waitBlocked, waitBlockedBy } from '../support/observed-applicability.mjs';

const require = createRequire(new URL('../../packages/db/package.json', import.meta.url));
const { Client } = require('pg');
const tables = ['users', 'patient_profiles', 'clinician_profiles', 'clinician_patient_assignments'];
const nativeTables = tables.map(table => `public.${table}`).join(', ');
const seedFence = `LOCK TABLE ${nativeTables} IN SHARE ROW EXCLUSIVE MODE`;
const nativeGate = `LOCK TABLE ${nativeTables} IN ROW EXCLUSIVE MODE`;
const advisoryKey = '235180006';
const auditColumns = 'id, actor_user_id, action_type, entity_type, entity_id, safe_metadata';
const operationColumns = 'id, actor_user_id, command, operation_key, fingerprint, target_route_id, result_route_id, result_route_version_id, audit_id';

const databaseError = code => error =>
  (error.meta?.driverAdapterError?.cause?.originalCode ?? error.meta?.code ?? error.code) === code;
const persistenceError = code => error => error.code === code;
const hash = () => randomBytes(32).toString('hex');

async function connect(url) {
  const client = new Client({
    connectionString: url, connectionTimeoutMillis: 3000, statement_timeout: 10000,
    lock_timeout: 5000, idle_in_transaction_session_timeout: 12000,
  });
  await client.connect();
  return client;
}

async function withFixture(run) {
  const url = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid.invalid/');
  assert.equal(url.protocol, 'postgresql:');
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Use a disposable loopback PostgreSQL instance');
  assert.equal(url.search, '', 'Connection overrides are excluded');
  const probe = await connect(url.href);
  try {
    const { rows: [server] } = await probe.query(`
      SELECT current_setting('server_version_num')::int AS version, pg_is_in_recovery() AS standby,
             current_database() AS database
    `);
    assert.deepEqual(server, { version: 180006, standby: false, database: 'egyhealth' });
  } finally {
    await probe.end();
  }
  await isolatedPharmacy(run);
}

async function withPrincipals(f, run) {
  const database = new URL(f.url).pathname.slice(1);
  assert.match(database, /^i1s2_[a-f0-9]{32}$/);
  const roles = {};
  try {
    await f.pool.query(`REVOKE CONNECT, TEMP ON DATABASE ${database} FROM PUBLIC`);
    await f.pool.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
    for (const zone of ['auth', 'core', 'fulfillment', 'reader']) {
      const name = `proof_${zone}_${hash().slice(0, 20)}`;
      const password = hash();
      await f.root.query(`CREATE ROLE ${name} LOGIN PASSWORD '${password}'
        NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`);
      const url = new URL(f.url);
      url.username = name;
      url.password = password;
      const role = { name, url: url.href };
      roles[zone] = role;
      await f.pool.query(`GRANT CONNECT ON DATABASE ${database} TO ${name}`);
      await f.pool.query(`GRANT USAGE ON SCHEMA public TO ${name}`);
      role.client = await connect(role.url);
      const { rows: [identity] } = await role.client.query(`
        SELECT current_user AS effective, session_user AS login, current_database() AS database,
               pg_is_in_recovery() AS standby, r.rolsuper OR r.rolcreatedb OR r.rolcreaterole
                 OR r.rolinherit OR r.rolreplication OR r.rolbypassrls AS elevated,
               EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid) AS member,
               EXISTS(SELECT 1 FROM pg_database WHERE datname=current_database() AND datdba=r.oid)
                 OR EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                           WHERE n.nspname='public' AND c.relowner=r.oid)
                 OR EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='public' AND nspowner=r.oid) AS owner
        FROM pg_roles r WHERE r.rolname=current_user
      `);
      assert.deepEqual(identity, { effective: name, login: name, database, standby: false, elevated: false, member: false, owner: false });
    }
    const { auth, core, fulfillment, reader } = roles;
    await f.pool.query(`
      GRANT SELECT (id, email, password_hash, role, status), INSERT (email, password_hash, role, status)
        ON public.users TO ${auth.name};
      GRANT SELECT (id, user_id, token_hash, revoked_at, expires_at), INSERT (user_id, token_hash, created_at, expires_at),
        UPDATE (revoked_at) ON public.sessions TO ${auth.name};
      GRANT INSERT (id, user_id, display_name) ON public.patient_profiles TO ${auth.name};
      GRANT INSERT (${auditColumns}) ON public.audit_logs TO ${auth.name}, ${fulfillment.name};
      GRANT SELECT (id, role, status) ON public.users TO ${core.name}, ${fulfillment.name}, ${reader.name};
      GRANT SELECT (id, user_id, display_name), UPDATE (display_name) ON public.patient_profiles TO ${core.name};
      GRANT SELECT (id, user_id, display_name) ON public.patient_profiles TO ${reader.name};
      GRANT SELECT (id, root_id, patient_id, pharmacy_id, author_user_id, assignment_id, predecessor_id, created_at)
        ON public.pharmacy_routes TO ${fulfillment.name};
      GRANT INSERT (${operationColumns}) ON public.pharmacy_operations TO ${fulfillment.name}
    `);
    await run(roles);
  } finally {
    await dropPrincipals(f, Object.values(roles));
  }
}

async function dropPrincipals(f, roles) {
  const closed = await Promise.allSettled(roles.map(async role => role.client?.end()));
  const names = roles.map(role => role.name);
  if (names.length) {
    await f.pool.query(`DROP OWNED BY ${names.join(', ')}`);
    await f.root.query(`DROP ROLE ${names.join(', ')}`);
  }
  const { rows: [remaining] } = await f.root.query(`
    SELECT (SELECT count(*)::int FROM pg_roles WHERE rolname=ANY($1::text[])) AS roles,
           (SELECT count(*)::int FROM pg_stat_activity WHERE usename=ANY($1::text[])) AS connections
  `, [names]);
  assert.deepEqual(remaining, { roles: 0, connections: 0 });
  for (const outcome of closed) {
    if (outcome.status === 'rejected') throw outcome.reason;
  }
}

async function transaction(client, run) {
  await client.query('BEGIN');
  try {
    await client.query("SET LOCAL transaction_timeout='15s'");
    return await run();
  } finally {
    await client.query('ROLLBACK');
  }
}

async function counts(pool) {
  const { rows: [snapshot] } = await pool.query(`
    SELECT (SELECT count(*)::int FROM public.users) AS users,
           (SELECT count(*)::int FROM public.patient_profiles) AS profiles,
           (SELECT count(*)::int FROM public.sessions) AS sessions,
           (SELECT count(*)::int FROM public.audit_logs) AS audit
  `);
  return snapshot;
}

async function namedStatements(run, patterns) {
  const attempted = [];
  const stop = observeApplicabilityQueries((query, next) => {
    const match = Object.entries(patterns).find(([, rule]) => rule.test(query.text));
    if (match) attempted.push(match[0]);
    return next();
  });
  try {
    await run();
    return attempted;
  } finally {
    stop();
  }
}

test('D-F4a-1 distinct non-owner zones deny native locks and protected capabilities', { timeout: 60000 }, () =>
  withFixture(f => withPrincipals(f, async roles => {
    const userId = f.users.patient.id;
    for (const [zone, { client }] of Object.entries(roles)) {
      assert.equal((await client.query('SELECT id FROM public.users WHERE id=$1', [userId])).rowCount, 1);
      const forbidden = [
        ['SELECT id FROM public.users WHERE id=$1 FOR NO KEY UPDATE', [userId]],
        ["UPDATE public.users SET role='PATIENT' WHERE id=$1", [userId]],
        ["UPDATE public.users SET status='ACTIVE' WHERE id=$1", [userId]],
        ['UPDATE public.users SET account_epoch=1 WHERE id=$1', [userId]],
        ['SELECT account_epoch FROM public.users'],
        ['SELECT id FROM public.audit_logs'],
        ['CREATE TABLE public.proof_ddl (id int)'],
        ['CREATE TEMP TABLE users (id uuid)'],
        ['ALTER TABLE public.users ADD COLUMN proof_ddl int'],
        ['SET ROLE ' + roles[zone === 'auth' ? 'core' : 'auth'].name],
      ];
      if (zone !== 'auth') forbidden.push(
        ['SELECT password_hash FROM public.users'],
        ['SELECT token_hash FROM public.sessions'],
        ['UPDATE public.sessions SET revoked_at=clock_timestamp() WHERE id=$1', [f.actors.patient.sessionId]],
      );
      if (zone !== 'fulfillment') forbidden.push(['SELECT id FROM public.pharmacy_routes']);
      if (zone !== 'core') forbidden.push(["UPDATE public.patient_profiles SET display_name='synthetic denied' WHERE user_id=$1", [userId]]);
      for (const [sql, values] of forbidden) await assert.rejects(client.query(sql, values), databaseError('42501'));
      for (const lock of [nativeGate, seedFence]) {
        await transaction(client, () => assert.rejects(client.query(lock), databaseError('42501')));
      }
    }

    const fulfillment = db.createPrescriptionPersistence(roles.fulfillment.url);
    const core = db.createPrescriptionPersistence(roles.core.url);
    try {
      const expected = await namedStatements(async () => {
        await pharmacyReject(fulfillment.pharmacy.read(f.actors.pharmacy, f.pharmacyOrg.id), 'PHARMACY_UNAVAILABLE');
        await assert.rejects(core.signedRead(f.actors.patient, null, f.signed.data.id), persistenceError('PRESCRIPTION_UNAVAILABLE'));
      }, { nativeGate: /^LOCK TABLE/, queue: /WITH visible AS MATERIALIZED/ });
      assert.deepEqual(expected, ['nativeGate', 'nativeGate']);
    } finally {
      await Promise.all([fulfillment.close(), core.close()]);
    }
  })));

test('D-F4a-1 Auth projections succeed while session writer and patient registration expose ACL gaps', { timeout: 60000 }, () =>
  withFixture(f => withPrincipals(f, async ({ auth }) => {
    const restricted = db.createAuthPersistence(auth.url);
    const registration = db.createPatientEntryPersistence(auth.url);
    const ownerRegistration = db.createPatientEntryPersistence(f.url);
    try {
      const user = f.users.patient;
      const credentials = await restricted.credentials(user.email);
      assert.deepEqual(Object.keys(credentials).sort(), ['id', 'passwordHash', 'status']);
      assert.equal(credentials.id, user.id);
      assert.ok(credentials.passwordHash === f.hash, 'Only the Auth projection may retrieve the synthetic credential');
      const initial = hash();
      const rotated = hash();
      assert.equal(await f.auth.createSession({ userId: user.id, verifiedHash: hash(), tokenHash: initial, previousHash: null }), null);
      const session = await f.auth.createSession({ userId: user.id, verifiedHash: f.hash, tokenHash: initial, previousHash: null });
      assert.equal((await restricted.resolve(initial)).sessionId, session.sessionId);
      assert.deepEqual(Object.keys(await restricted.resolve(initial)).sort(), ['email', 'expiresAt', 'role', 'sessionId', 'userId']);
      assert.equal(await restricted.resolve(hash()), null);
      await f.pool.query('UPDATE public.sessions SET expires_at=clock_timestamp() WHERE id=$1', [session.sessionId]);
      assert.equal(await restricted.resolve(initial), null);
      await f.pool.query('UPDATE public.sessions SET expires_at=$2 WHERE id=$1', [session.sessionId, session.expiresAt]);
      assert.equal((await restricted.resolve(initial)).sessionId, session.sessionId);

      const start = await counts(f.pool);
      const restrictedLogin = () => restricted.createSession({ userId: user.id, verifiedHash: f.hash, tokenHash: rotated, previousHash: initial });
      await assert.rejects(restrictedLogin(), databaseError('42501'));
      assert.deepEqual(await counts(f.pool), start);
      assert.equal((await restricted.resolve(initial)).sessionId, session.sessionId);
      assert.equal(await restricted.resolve(rotated), null);
      await assert.rejects(auth.client.query('SELECT * FROM public.users WHERE id=$1', [user.id]), databaseError('42501'));
      // Probe the generated projection after the already-proven native row-lock gap.
      await assert.rejects(auth.client.query('SELECT created_at FROM public.sessions WHERE id=$1', [session.sessionId]), databaseError('42501'));
      const revoked = await namedStatements(
        () => assert.rejects(restricted.revoke(initial), databaseError('42501')),
        { lock: /FOR UPDATE/, fullSession: /SELECT .*"created_at".*FROM "public"\."sessions"/s },
      );
      assert.deepEqual(revoked, ['lock', 'fullSession']);
      assert.equal((await restricted.resolve(initial)).sessionId, session.sessionId);
      const replacement = await f.auth.createSession({ userId: user.id, verifiedHash: f.hash, tokenHash: rotated, previousHash: initial });
      assert.equal(await restricted.resolve(initial), null);
      assert.equal((await restricted.resolve(rotated)).sessionId, replacement.sessionId);
      assert.equal(await f.auth.revoke(rotated), true);
      assert.equal(await f.auth.revoke(rotated), false);
      assert.equal(await restricted.resolve(rotated), null);
      assert.deepEqual(await counts(f.pool), { ...start, sessions: start.sessions + 1, audit: start.audit + 3 });

      const input = { email: randomUUID() + '@example.invalid', displayName: 'Synthetic registration', passwordHash: f.hash };
      const before = await counts(f.pool);
      await assert.rejects(ownerRegistration.register({ ...input, role: 'CLINICIAN' }), persistenceError('PATIENT_ENTRY_INVALID'));
      const registrationStages = await namedStatements(
        () => assert.rejects(registration.register(input), persistenceError('PATIENT_ENTRY_UNAVAILABLE')),
        { user: /INSERT INTO public\.users/, profile: /INSERT INTO "public"\."patient_profiles".*RETURNING/s,
          audit: /INSERT INTO "public"\."audit_logs"/ },
      );
      assert.deepEqual(registrationStages, ['user', 'profile']);
      assert.deepEqual(await counts(f.pool), before);
      const { rows: [acl] } = await auth.client.query(`
        SELECT has_column_privilege('public.users','role','INSERT') AS role,
               has_column_privilege('public.users','status','INSERT') AS status,
               has_column_privilege('public.users','role','UPDATE') AS role_update,
               has_column_privilege('public.patient_profiles','id','SELECT') AS returning_id
      `);
      assert.deepEqual(acl, { role: true, status: true, role_update: false, returning_id: false });
      await ownerRegistration.register(input);
      await ownerRegistration.register({ ...input, displayName: 'Synthetic losing duplicate' });
      const { rows } = await f.pool.query(`
        SELECT u.role, u.status, p.display_name, a.actor_user_id, a.action_type
        FROM public.users u JOIN public.patient_profiles p ON p.user_id=u.id
        JOIN public.audit_logs a ON a.entity_id=u.id WHERE u.email=$1
      `, [input.email]);
      assert.deepEqual(rows, [{
        role: 'PATIENT', status: 'ACTIVE', display_name: input.displayName,
        actor_user_id: null, action_type: 'PATIENT_SELF_REGISTERED',
      }]);
      assert.deepEqual(await counts(f.pool), { ...before, users: before.users + 1, profiles: before.profiles + 1, audit: before.audit + 1 });
    } finally {
      await Promise.all([restricted.close(), registration.close(), ownerRegistration.close()]);
    }
  })));

test('D-F4a-1 invoker needs deferred audit read under one role and rolls back both proposed facts', { timeout: 60000 }, () =>
  withFixture(f => withPrincipals(f, async ({ fulfillment }) => {
    const route = await f.readyPharmacy();
    const patron = f.actors.pharmacy.userId;
    const { rows: [prior] } = await f.pool.query(`
      SELECT result_route_version_id FROM public.pharmacy_operations WHERE result_route_id=$1 AND command='ACCEPT'
    `, [route.data.id]);
    const { rows: [functionAcl] } = await f.pool.query(`
      SELECT p.prosecdef, t.tgdeferrable, t.tginitdeferred
      FROM pg_trigger t JOIN pg_proc p ON p.oid=t.tgfoid
      WHERE t.tgrelid='public.pharmacy_operations'::regclass AND t.tgname='pharmacy_complete'
        AND p.oid='public.i3_pharmacy_complete()'::regprocedure
    `);
    assert.deepEqual(functionAcl, { prosecdef: false, tgdeferrable: true, tginitdeferred: true });
    const before = await pharmacyCounts(f);
    for (const boundary of ['SET CONSTRAINTS public.pharmacy_complete IMMEDIATE', 'COMMIT']) {
      await transaction(fulfillment.client, async () => {
        const opId = randomUUID();
        const auditId = randomUUID();
        assert.equal((await fulfillment.client.query(`
          INSERT INTO public.audit_logs (${auditColumns}) VALUES ($1,$2,'PHARMACY_ACCEPT','pharmacy_route',$3,'{}')
        `, [auditId, patron, route.data.id])).rowCount, 1);
        assert.equal((await fulfillment.client.query(`
          INSERT INTO public.pharmacy_operations (${operationColumns})
          VALUES ($1,$2,'ACCEPT',$3,$4,$5,$5,$6,$7)
        `, [opId, patron, randomUUID(), hash(), route.data.id, prior.result_route_version_id, auditId])).rowCount, 1);
        await assert.rejects(fulfillment.client.query(boundary), error =>
          error.code === '42501' && /audit_logs/.test(error.message) && /i3_pharmacy_complete/.test(error.where));
        const { rows: [state] } = await f.pool.query(`
          SELECT EXISTS(SELECT 1 FROM public.audit_logs WHERE id=$1) AS audit,
                 EXISTS(SELECT 1 FROM public.pharmacy_operations WHERE id=$2) AS operation
        `, [auditId, opId]);
        assert.deepEqual(state, { audit: false, operation: false });
      });
      assert.deepEqual(await pharmacyCounts(f), before);
    }
  })));

test('M25 guard stays dark and denies with no projection before and after the native ACL boundary', { timeout: 60000 }, () =>
  withFixture(f => withPrincipals(f, async ({ reader }) => {
    assert.equal(Object.hasOwn(db, 'createCareJourneyGuardPersistence'), false);
    const guard = createCareJourneyGuardPersistence(reader.url);
    const ownerGuard = createCareJourneyGuardPersistence(f.url);
    let callbacks = 0;
    const scope = {
      patientId: f.users.patient.profileId, clinicianId: f.users.clinician.profileId,
      organizationId: f.clinicOrg.id, journeyId: null, resourceClass: 'PROFILE',
      loadProjection: () => { callbacks += 1; },
    };
    const actor = ({ userId, sessionId, role }) => ({ userId, sessionId, role });
    try {
      const result = await guard.evaluateReadAccess({ ...scope, actor: actor(f.actors.patient) });
      assert.deepEqual(result, {
        decision: 'DENY', reason: 'ROLE_NOT_CLINICIAN', evaluatedAt: null, journeyId: null,
        scopeVersion: null, policyVersion: null, resourceClass: 'PROFILE', projection: null,
      });
      const request = { ...scope, actor: actor(f.actors.clinician) };
      const attempts = await namedStatements(
        () => assert.rejects(guard.evaluateReadAccess(request), persistenceError('CJP_GUARD_UNAVAILABLE')),
        { nativeGate: /^LOCK TABLE/, journey: /public\.care_journeys/ },
      );
      assert.deepEqual(attempts, ['nativeGate']);
      const denied = await ownerGuard.evaluateReadAccess(request);
      assert.equal(denied.decision, 'OUTSIDE_COHORT');
      assert.equal(denied.reason, 'NOT_IN_CARE_JOURNEY_COHORT');
      assert.deepEqual([denied.journeyId, denied.scopeVersion, denied.policyVersion, denied.projection], [null, null, null, null]);
      assert.equal(callbacks, 0);
    } finally {
      await Promise.all([guard.close(), ownerGuard.close()]);
    }
  })));

async function d36Race(pool, [first, second], pauseAfter, expectedWait, fixture, rollback = false) {
  const held = signal();
  const release = signal();
  const waiting = new Set();
  let holder;
  let firstResult;
  let secondResult;
  const stop = observeApplicabilityQueries((query, next) => {
    if (expectedWait(query)) waiting.add(query.pid);
    if (holder !== undefined || !pauseAfter(query)) return next();
    holder = query.pid;
    return Promise.resolve(next()).then(async result => {
      held.resolve();
      await release.promise;
      if (rollback) throw new Error('Synthetic failure after tentative source audit');
      return result;
    });
  });
  try {
    firstResult = first();
    firstResult.catch(() => {});
    await Promise.race([held.promise, firstResult.then(() => assert.fail('Expected transaction pause'))]);
    secondResult = second();
    secondResult.catch(() => {});
    const waiter = await waitBlockedBy(pool, holder);
    assert.ok(waiting.has(waiter), 'The waiter must be at the intended recipient fence');
    const result = await pool.query('SELECT pg_blocking_pids($1) AS blockers', [waiter]);
    assert.deepEqual(result.rows[0].blockers, [holder]);
    release.resolve();
    const results = await Promise.allSettled([firstResult, secondResult]);
    if (rollback) {
      assert.equal(results[0].status, 'rejected');
      assert.equal(results[0].reason.code, 'PRESCRIPTION_UNAVAILABLE');
    } else if (results[0].status === 'rejected') {
      throw results[0].reason;
    }
    if (results[1].status === 'rejected') throw results[1].reason;
    console.log('PKG3A_D36_BLOCKING_EDGE', JSON.stringify({ ...fixture, holder, waiter, rollback }));
    return results.map(result => result.value);
  } finally {
    held.resolve();
    release.resolve();
    await Promise.allSettled([firstResult, secondResult]);
    stop();
  }
}

for (const kind of ['CANCEL', 'REPLACE', 'PRIVACY']) {
  for (const sourceFirst of [true, false]) {
    test(`D36 unhinted queue and ${kind} serialize on recipient organization, source first=${sourceFirst}`, { timeout: 60000 }, () =>
      withFixture(async f => {
        const route = await f.readyPharmacy();
        const queue = () => f.pharmacy.read(f.actors.pharmacy, f.pharmacyOrg.id);
        const before = await pharmacyCounts(f);
        const source = () => f.command(f.c, f.signed, kind, kind === 'REPLACE'
          ? prescriptionBody({ reason: 'Synthetic source replacement' })
          : { reason: 'Synthetic source restriction' });
        const sourceWrite = ({ text, values }) => kind === 'PRIVACY'
          ? /INSERT INTO public\.prescription_privacy_restrictions/.test(text) && values?.[2] === f.signed.data.id
          : /INSERT INTO public\.prescription_versions/.test(text) && values?.[1] === f.signed.data.id;
        const queueRead = ({ text }) => /WITH visible AS MATERIALIZED/.test(text);
        const recipientFence = ({ text, values }) =>
          /SELECT id FROM public\.organizations.*FOR SHARE/.test(text) && values?.[0] === f.pharmacyOrg.id;
        const operations = sourceFirst ? [source, queue] : [queue, source];
        const results = await d36Race(f.pool, operations, sourceFirst ? sourceWrite : queueRead,
          sourceFirst ? recipientFence : sourceWrite, { kind, sourceFirst });
        const racedQueue = results[sourceFirst ? 1 : 0];
        assert.equal(racedQueue.meta.total, sourceFirst ? 0 : 1);
        assert.deepEqual(racedQueue.data.map(record => record.id), sourceFirst ? [] : [route.data.id]);
        const after = await queue();
        assert.equal(after.meta.total, 0);
        assert.deepEqual(after.data, []);
        const persisted = await pharmacyCounts(f);
        assert.equal(persisted.audit_logs, before.audit_logs + 1);
        assert.deepEqual({ ...persisted, audit_logs: before.audit_logs }, before);
        const { rows: [facts] } = await f.pool.query(`
          SELECT r.root_id, v.state, ri.item_id, o.command
          FROM public.pharmacy_routes r
          JOIN public.pharmacy_route_versions v ON v.route_id=r.id AND v.version=2
          JOIN public.pharmacy_route_items ri ON ri.route_id=r.id
          JOIN public.pharmacy_operations o ON o.id=v.operation_id
          WHERE r.id=$1
        `, [route.data.id]);
        assert.deepEqual(facts, {
          root_id: f.signed.data.id, state: 'ACCEPTED', item_id: f.signed.data.items[0].id, command: 'ACCEPT',
        });
        const { rows: [sourceState] } = await f.pool.query(`
          SELECT v.state, v.replacement_id,
                 EXISTS(SELECT 1 FROM public.prescription_privacy_restrictions p WHERE p.target_root_id=v.root_id) AS restricted
          FROM public.prescription_versions v WHERE v.root_id=$1 ORDER BY v.version DESC LIMIT 1
        `, [f.signed.data.id]);
        assert.deepEqual(sourceState, {
          state: { CANCEL: 'CANCELLED', REPLACE: 'REPLACED', PRIVACY: 'SIGNED' }[kind],
          replacement_id: kind === 'REPLACE' ? results[sourceFirst ? 0 : 1].data.id : null,
          restricted: kind === 'PRIVACY',
        });
      }));
  }
}

test('D36 source rollback after tentative audit releases the unhinted queue and permits explicit retry', { timeout: 60000 }, () =>
  withFixture(async f => {
    const route = await f.readyPharmacy();
    const operationKey = randomUUID();
    const before = await pharmacyCounts(f);
    const source = () => f.command(f.c, f.signed, 'PRIVACY', { operationKey, reason: 'Synthetic rollback control' });
    const queue = () => f.pharmacy.read(f.actors.pharmacy, f.pharmacyOrg.id);
    const sourceAudit = ({ text, values }) => /INSERT INTO public\.audit_logs/.test(text) && values?.[2] === 'PRESCRIPTION_PRIVACY';
    const recipientFence = ({ text, values }) =>
      /SELECT id FROM public\.organizations.*FOR SHARE/.test(text) && values?.[0] === f.pharmacyOrg.id;
    const [, readAfterRollback] = await d36Race(f.pool, [source, queue], sourceAudit, recipientFence,
      { kind: 'PRIVACY', sourceFirst: true }, true);
    assert.equal(readAfterRollback.meta.total, 1);
    assert.deepEqual(readAfterRollback.data.map(record => record.id), [route.data.id]);
    assert.deepEqual(await pharmacyCounts(f), before);
    const operationCount = async () => (await f.pool.query(`
      SELECT count(*)::int AS rows FROM public.prescription_operations WHERE operation_key=$1
    `, [operationKey])).rows[0].rows;
    assert.equal(await operationCount(), 0);
    await source();
    assert.equal(await operationCount(), 1);
    assert.deepEqual((await queue()).data, []);
    assert.deepEqual(await pharmacyCounts(f), { ...before, audit_logs: before.audit_logs + 1 });
  }));

test('D36 wrong zone, route and item preserve artifact state, authorized dispense commits one fact and audit', { timeout: 60000 }, () =>
  withFixture(async f => {
    const route = await f.readyPharmacy();
    const before = await pharmacyCounts(f);
    await pharmacyReject(f.pharmacy.read(f.actors.pharmacy, f.pharmacy2.id, route.data.id));
    await pharmacyReject(f.staff('DISPENSE', route, { itemId: f.signed.data.items[0].id }, f.actors.patient));
    await pharmacyReject(f.dispense(route, { itemId: randomUUID() }));
    assert.deepEqual(await pharmacyCounts(f), before);
    const operationKey = randomUUID();
    const written = await f.dispense(route, { operationKey });
    const replay = await f.dispense(route, { operationKey });
    assert.deepEqual(replay.data, written.data);
    assert.equal(written.data.items[0].fulfillmentState, 'FULLY_DISPENSED');
    const { rows } = await f.pool.query(`
      SELECT d.route_id, d.item_id, d.actor_user_id, a.action_type, a.entity_id, a.safe_metadata
      FROM public.pharmacy_dispenses d JOIN public.pharmacy_operations o ON o.id=d.operation_id
      JOIN public.audit_logs a ON a.id=o.audit_id WHERE o.operation_key=$1
    `, [operationKey]);
    assert.deepEqual(rows, [{
      route_id: route.data.id, item_id: f.signed.data.items[0].id, actor_user_id: f.actors.pharmacy.userId,
      action_type: 'PHARMACY_DISPENSE', entity_id: route.data.id, safe_metadata: {},
    }]);
    assert.deepEqual(await pharmacyCounts(f), {
      ...before, pharmacy_dispenses: before.pharmacy_dispenses + 1, pharmacy_operations: before.pharmacy_operations + 1,
      audit_logs: before.audit_logs + 1,
    });
  }));

async function waitForEdge(pool, holder, waiter, kind) {
  await waitBlocked(pool, waiter.processID, 3000, holder.processID);
  const { rows: [edge] } = await pool.query(`
    SELECT pg_blocking_pids($2) AS blockers,
           EXISTS(SELECT 1 FROM pg_locks WHERE pid=$1 AND locktype=$3 AND granted) AS held,
           EXISTS(SELECT 1 FROM pg_locks WHERE pid=$2 AND locktype=$3 AND NOT granted) AS waiting
  `, [holder.processID, waiter.processID, kind]);
  assert.deepEqual(edge, { blockers: [holder.processID], held: true, waiting: true });
  console.log('PKG3A_BLOCKING_EDGE', JSON.stringify({ kind, holder: holder.processID, waiter: waiter.processID }));
}

const runtimeGate = (client, key = advisoryKey) => client.query('SELECT pg_catalog.pg_advisory_xact_lock_shared($1::bigint)', [key]);
const exclusiveGate = client => client.query('SELECT pg_catalog.pg_advisory_xact_lock($1::bigint)', [advisoryKey]);

async function heldSeedTables(client) {
  const { rows } = await client.query(`
    SELECT c.relname FROM pg_locks l JOIN pg_class c ON c.oid=l.relation
    WHERE l.pid=pg_backend_pid() AND l.mode='ShareRowExclusiveLock' AND l.granted AND c.relname=ANY($1::text[])
    ORDER BY c.relname
  `, [tables]);
  return rows.map(row => row.relname);
}

test('D-F4a-2 test-local hybrid preserves the native seed fence and serializes in both orders', { timeout: 60000 }, () =>
  withFixture(f => withPrincipals(f, async ({ core, reader }) => {
    const seed = await connect(f.url);
    const runtime = core.client;
    const other = reader.client;
    const patient = f.users.patient.profileId;
    const read = async client => (await client.query('SELECT display_name FROM public.patient_profiles WHERE id=$1', [patient])).rows[0].display_name;
    const write = async (client, value) => {
      assert.equal((await client.query('UPDATE public.patient_profiles SET display_name=$1 WHERE id=$2', [value, patient])).rowCount, 1);
    };
    try {
      const original = await read(runtime);
      await transaction(runtime, async () => transaction(other, async () => {
        await runtimeGate(runtime);
        await runtimeGate(other);
        const { rows } = await f.pool.query(`
          SELECT pid FROM pg_locks WHERE pid=ANY($1::int[]) AND locktype='advisory' AND mode='ShareLock'
            AND granted AND objid=$2::oid ORDER BY pid
        `, [[runtime.processID, other.processID], advisoryKey]);
        assert.deepEqual(rows.map(row => row.pid), [runtime.processID, other.processID].sort((a, b) => a - b));
      }));
      // Runtime first. The seed has no native seed lock while it waits for the early gate.
      await transaction(runtime, async () => transaction(seed, async () => {
        await runtimeGate(runtime);
        await write(runtime, 'Synthetic runtime commit');
        const seedPending = exclusiveGate(seed);
        seedPending.catch(() => {});
        try {
          await waitForEdge(f.pool, runtime, seed, 'advisory');
          assert.equal(await read(other), original);
          const { rows: [native] } = await f.pool.query(`
            SELECT count(*)::int AS held FROM pg_locks WHERE pid=$1 AND mode='ShareRowExclusiveLock' AND granted
          `, [seed.processID]);
          assert.equal(native.held, 0);
          await runtime.query('COMMIT');
          await seedPending;
          await seed.query(seedFence);
          assert.deepEqual(await heldSeedTables(seed), [...tables].sort());
          assert.equal(await read(seed), 'Synthetic runtime commit');
        } finally {
          await runtime.query('ROLLBACK');
          await Promise.allSettled([seedPending]);
        }
      }));

      // Seed first, then an admitted runtime read sees only the prior committed state after rollback.
      await transaction(seed, async () => transaction(runtime, async () => {
        await exclusiveGate(seed);
        await seed.query(seedFence);
        assert.deepEqual(await heldSeedTables(seed), [...tables].sort());
        await write(seed, 'Synthetic seed rollback');
        const runtimePending = runtimeGate(runtime);
        runtimePending.catch(() => {});
        try {
          await waitForEdge(f.pool, seed, runtime, 'advisory');
          await transaction(other, async () => {
            await runtimeGate(other, '235180007');
            assert.equal(await read(other), 'Synthetic runtime commit');
          });
          await seed.query('ROLLBACK');
          await runtimePending;
          assert.equal(await read(runtime), 'Synthetic runtime commit');
          await runtime.query('COMMIT');
        } finally {
          await seed.query('ROLLBACK');
          await Promise.allSettled([runtimePending]);
        }
      }));

      // A native writer with no advisory participation still collides with the original fence.
      await transaction(seed, async () => transaction(runtime, async () => {
        await exclusiveGate(seed);
        await seed.query(seedFence);
        await runtime.query("SET LOCAL lock_timeout='1750ms'");
        const blocked = write(runtime, 'Synthetic native timeout');
        const timedOut = assert.rejects(blocked, databaseError('55P03'));
        timedOut.catch(() => {});
        await waitForEdge(f.pool, seed, runtime, 'relation');
        await timedOut;
        await assert.rejects(runtime.query('SELECT 1'), databaseError('25P02'));
      }));
      assert.equal(await read(runtime), 'Synthetic runtime commit');

      // Inverted native order exposes the exact mixed-protocol boundary: seed has its advisory
      // gate but must wait for an unparticipating native writer before it can be exclusive.
      await transaction(runtime, async () => transaction(seed, async () => {
        await write(runtime, 'Synthetic native rollback');
        await exclusiveGate(seed);
        const fencePending = seed.query(seedFence);
        fencePending.catch(() => {});
        try {
          await waitForEdge(f.pool, runtime, seed, 'relation');
          await runtime.query('ROLLBACK');
          await fencePending;
          assert.deepEqual(await heldSeedTables(seed), [...tables].sort());
          assert.equal(await read(seed), 'Synthetic runtime commit');
          await seed.query('COMMIT');
        } finally {
          await runtime.query('ROLLBACK');
          await Promise.allSettled([fencePending]);
        }
      }));
      const { rows: [cleanup] } = await f.pool.query(`
        SELECT count(*)::int AS remaining FROM pg_locks WHERE pid=ANY($1::int[])
      `, [[seed.processID, runtime.processID, other.processID]]);
      assert.equal(cleanup.remaining, 0);
      assert.equal(await read(runtime), 'Synthetic runtime commit');
    } finally {
      await seed.end();
    }
  })));
