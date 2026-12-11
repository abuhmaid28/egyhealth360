import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import ts from "typescript";

const CONTRACTS_PATH = "apps/web/src/lib/api/contracts.ts";
const EXPECTED_CONTRACTS_BLOB_SHA = "8a7b4efb59f38da37bcb38d8a912edf225867e89";

function gitBlobSha1(bytes) {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function normalizeCrlfToLf(bytes) {
  const input = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  const out = Buffer.allocUnsafe(input.length);
  let written = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] === 0x0d && i + 1 < input.length && input[i + 1] === 0x0a) {
      continue;
    }
    out[written++] = input[i];
  }
  return out.subarray(0, written);
}

function readCommittedBlobSha(filePath, exec = execFileSync) {
  try {
    const inTree = exec("git", ["rev-parse", "--is-inside-work-tree"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (inTree !== "true") return null;
  } catch {
    return null;
  }
  return exec("git", ["rev-parse", "--verify", `HEAD:${filePath}`], { encoding: "utf8" }).trim();
}

function verifyContractsBlobIdentity({
  filePath = CONTRACTS_PATH,
  expectedSha = EXPECTED_CONTRACTS_BLOB_SHA,
  readFile = readFileSync,
  readCommittedSha = readCommittedBlobSha,
} = {}) {
  const workingTreeSha = gitBlobSha1(normalizeCrlfToLf(readFile(filePath)));
  assert.equal(workingTreeSha, expectedSha, `Normalized working-tree blob mismatch for ${filePath}`);
  const committedSha = readCommittedSha(filePath);
  if (committedSha !== null) {
    assert.equal(committedSha, expectedSha, `Committed Git blob mismatch for HEAD:${filePath}`);
  }
  return { workingTreeSha, committedSha };
}

const webRequire = createRequire(resolve("apps/web/package.json"));
const React = webRequire("react");
const { renderToStaticMarkup } = webRequire("react-dom/server");
let locale = "en", role = "PATIENT", apiCalls = 0;
const homes = { PATIENT: "/patient", CLINICIAN: "/doctor", PHARMACY_STAFF: "/pharmacy", ADMIN: "/admin", LAB_STAFF: "/laboratory" };
const cache = new Map();

function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const source = readFileSync(file, "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const require = (name) => {
    if (name.endsWith(".css")) return { default: new Proxy({}, { get: (_, k) => String(k) }) };
    if (name === "next/link") return { default: ({ children, ...props }) => React.createElement("a", props, children) };
    if (name === "next/navigation") return { usePathname: () => homes[role] };
    if (name.endsWith("i18n/context")) return { useLocale: () => ({ locale, t: (text) => locale === "ar" ? (load(resolve("apps/web/src/lib/i18n/ar.ts")).ar[text] ?? text) : text }), LanguageSwitch: () => null };
    if (name === "./context") return { useApp: () => ({ api: new Proxy({ mode: "live" }, { get: (obj, key) => key === "mode" ? obj.mode : () => { apiCalls++; throw new Error("Render must not invoke adapters"); } }), session: { role, mode: "live", name: "Recorded <source> identity" } }) };
    if (name === "./ui") return { Icon: () => React.createElement("svg", { "aria-hidden": true }) };
    if (name.startsWith(".")) {
      const base = resolve(dirname(file), name);
      const target = [base, base + ".ts", base + ".tsx"].find(existsSync);
      assert.ok(target, `Unresolved source-relative module: ${name}`);
      return load(target);
    }
    return webRequire(name);
  };
  new Function("exports", "require", output)(exports, require);
  return exports;
}

const { PortalShell } = load(resolve("apps/web/src/components/portal-shell.tsx"));

for (const candidate of Object.keys(homes)) test(`Combined ${candidate} has one shared session-only T1 selector, scoped content and honest role shell`, () => {
  role = candidate;
  for (locale of ["ar", "en"]) {
    apiCalls = 0;
    const html = renderToStaticMarkup(React.createElement(PortalShell, { toast: "", onDismiss: () => {}, onLogout: async () => {}, children: React.createElement("p", null, "Permitted source") }));
    assert.match(html, /data-frontend-v2="true"/);
    assert.match(html, new RegExp(`data-portal-shell="${role}"`));
    assert.match(html, new RegExp(`dir="${locale === "ar" ? "rtl" : "ltr"}"`));
    assert.equal((html.match(/<select/g) || []).length, 1);
    for (const value of ["system", "light", "dark"]) assert.ok(html.includes(`value="${value}"`));
    assert.ok(html.includes(`href="${homes[role]}/settings"`));
    assert.equal(html.includes('data-frontend-v2-content="true"'), role === "PATIENT" || role === "CLINICIAN");
    assert.doesNotMatch(html, /data-theme=/);
    assert.equal(apiCalls, 0);
  }
});

test("Clean-room 82-path F7 candidate keeps S1 pharmacy-live/read and excluded offline tooling out of apps/web", () => {
  function inspect(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) inspect(path);
      else if (/\.[jt]sx?$/.test(path)) {
        const source = readFileSync(path, "utf8");
        assert.doesNotMatch(source, /(?:from\s*|import\s*\(|require\s*\()["'][^"']*(?:public-preview-safety|verify-public-preview|pharmacy-read|pharmacy-live)/, path);
      }
    }
  }
  inspect(resolve("apps/web/app"));
  inspect(resolve("apps/web/src"));
  for (const blockedOrExcluded of [
    "apps/web/src/lib/api/pharmacy-read.ts",
    "apps/web/src/lib/api/pharmacy-live.ts",
    "apps/web/src/components/v2/pharmacy-live-read.tsx",
    "apps/web/src/components/v2/pharmacy-live-read.module.css",
    "docs/frontend-v2-slices",
    "docs/visual-evidence/135",
    "apps/web/public/brand/dp02",
    "apps/web/public/visual-recovery",
  ]) {
    assert.equal(existsSync(blockedOrExcluded), false, `Blocked/excluded path must stay absent: ${blockedOrExcluded}`);
  }
});

test("Clean-room F7 preserves 82-path contracts.ts, safe live.ts fence, and maintained docs/governance", () => {
  verifyContractsBlobIdentity();
  const liveSrc = readFileSync("apps/web/src/lib/api/live.ts", "utf8");
  assert.doesNotMatch(liveSrc, /pharmacyRead|pharmacy-live|PharmacyEngine/);
  assert.match(liveSrc, /actorIdentity/);
  assert.match(liveSrc, /authGeneration/);
  assert.equal(statSync("scripts/test-ui-visual-recovery.sh").mode & 0o111 ? "100755" : "100644", "100755");

  const currentStatus = readFileSync("docs/CURRENT_STATUS.md", "utf8");
  assert.match(currentStatus, /^# Current status/m);
  assert.ok(currentStatus.includes("FOUNDATION_CHARTER.md"));
  assert.ok(currentStatus.includes("SAFE_DEMO_PREVIEW_DEPLOYMENT.md"));

  const sourceOfTruth = readFileSync("docs/SOURCE_OF_TRUTH.md", "utf8");
  for (const marker of ["## CURRENT AUTHORITATIVE", "## ACCEPTED CONTRACT", "## HISTORICAL EVIDENCE", "CURRENT_STATUS.md", "SAFE_DEMO_PREVIEW_DEPLOYMENT.md", "PRIMARY_AI_OWNERSHIP_HANDOVER.md"]) {
    assert.ok(sourceOfTruth.includes(marker), `Missing SOURCE_OF_TRUTH marker: ${marker}`);
  }
  const checkDocsEnv = { ...process.env };
  delete checkDocsEnv.GITHUB_EVENT_PATH;
  const docCheck = execFileSync(process.execPath, ["scripts/ci/check-docs.mjs"], { encoding: "utf8", env: checkDocsEnv });
  assert.match(docCheck, /: PASS$/m);
});

test("contracts.ts blob identity verification handles CRLF checkouts and rejects tampering", () => {
  const realResult = verifyContractsBlobIdentity();
  assert.equal(realResult.workingTreeSha, EXPECTED_CONTRACTS_BLOB_SHA);
  assert.equal(realResult.committedSha, EXPECTED_CONTRACTS_BLOB_SHA);

  const lfBytes = normalizeCrlfToLf(readFileSync(CONTRACTS_PATH));
  assert.equal(gitBlobSha1(lfBytes), EXPECTED_CONTRACTS_BLOB_SHA);

  const crlfBytes = Buffer.from(lfBytes.toString("utf8").replace(/\n/g, "\r\n"), "utf8");
  assert.notEqual(gitBlobSha1(crlfBytes), EXPECTED_CONTRACTS_BLOB_SHA);

  const crlfResult = verifyContractsBlobIdentity({
    readFile: () => crlfBytes,
    readCommittedSha: () => EXPECTED_CONTRACTS_BLOB_SHA,
  });
  assert.equal(crlfResult.workingTreeSha, EXPECTED_CONTRACTS_BLOB_SHA);
  assert.equal(crlfResult.committedSha, EXPECTED_CONTRACTS_BLOB_SHA);

  const fallbackResult = verifyContractsBlobIdentity({
    readFile: () => crlfBytes,
    readCommittedSha: () => null,
  });
  assert.equal(fallbackResult.workingTreeSha, EXPECTED_CONTRACTS_BLOB_SHA);
  assert.equal(fallbackResult.committedSha, null);

  assert.throws(
    () => verifyContractsBlobIdentity({ readFile: () => Buffer.concat([lfBytes, Buffer.from("\n// tampered\n")]), readCommittedSha: () => EXPECTED_CONTRACTS_BLOB_SHA }),
    assert.AssertionError,
  );
  assert.throws(
    () => verifyContractsBlobIdentity({ readFile: () => Buffer.concat([crlfBytes, Buffer.from("// tampered\r\n")]), readCommittedSha: () => null }),
    assert.AssertionError,
  );
  assert.throws(
    () => verifyContractsBlobIdentity({ readFile: () => Buffer.from(lfBytes.toString("utf8").replace("\n", "\r"), "utf8"), readCommittedSha: () => EXPECTED_CONTRACTS_BLOB_SHA }),
    assert.AssertionError,
  );
  assert.throws(
    () => verifyContractsBlobIdentity({ readFile: () => crlfBytes, readCommittedSha: () => "0".repeat(40) }),
    assert.AssertionError,
  );
});
