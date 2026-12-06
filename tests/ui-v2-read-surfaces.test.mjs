import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import ts from "typescript";

const root = "apps/web/src/";
// Reviewed immutable baseline5355ae5. Digests keep scope tests independent of CI checkout depth.
const baseline = {
  "apps/web/src/components/patient-my-care.tsx": {
    "sha256": "b7b746b670aafd067ce8f46da6c4c6afa77e28f679d7ac56db0c088ee7961ea5"
  },
  "apps/web/src/components/clinician-consultation-presentation.tsx": {
    "sha256": "94509d8def649fb09caca8e2ffbe5562e42f8afcb79c1398543bdc5a6ae80ce0"
  },
  "apps/web/src/components/patient-my-care.module.css": {
    "characters": 35703,
    "sha256": "c6295daeacdd1cdff81127e0c13e43ee7a6739ba8af8ad8eb0d3bf603639c909"
  },
  "apps/web/src/components/clinician-consultation.module.css": {
    "characters": 21529,
    "sha256": "3f139ece2068afad2cf36d28e9af9e62d48d8976e00f4b32c32371fdde03deb6"
  },
  "scripts/support/ui-staging-time-browser.mjs": {
    "sha256": "dd8ba6e8432f5ab83b660cfa8187b0b1c4f86498f81f7fc3ea87533e00b7ff4e"
  }
};
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const webRequire = createRequire(new URL("../apps/web/package.json", import.meta.url));
const React = webRequire("react");
const { renderToStaticMarkup } = webRequire("react-dom/server");
const styles = new Proxy({}, { get: (_, name) => String(name) });
const read = (path) => readFileSync(path, "utf8");
function evaluate(source, bindings = {}) {
  const exports = {};
  const require = (name) => {
    if (name.endsWith(".module.css")) return { default: styles };
    return webRequire(name);
  };
  new Function("exports", "require", ...Object.keys(bindings), ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2023 },
  }).outputText)(exports, require, ...Object.values(bindings));
  return exports;
}
const copy = evaluate(read(root + "lib/patient-my-care-copy.ts")).myCareCopy;
const dictionary = evaluate(read(root + "lib/i18n/ar.ts")).ar;
const presentation = evaluate(read(root + "lib/presentation.ts"));
const dates = evaluate(read(root + "lib/patient-my-care.ts"));
const avatar = evaluate(read(root + "lib/patient-my-care-avatar.ts"));
const neutral = evaluate(read(root + "components/v2/read-context.tsx"));
const Link = ({ children, ...props }) => React.createElement("a", props, children);
const Icon = () => React.createElement("svg", { "aria-hidden": true });
// Real approved component (including Next Image), not a replacement wordmark.
const { BrandLogo } = evaluate(read(root + "components/brand-logo.tsx"));
let locale = "en";
const translate = (text) => locale === "ar" ? dictionary[text] ?? text : text;
const useLocale = () => ({ locale, t: translate });
function functions(file, names) {
  const source = read(file);
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  return ast.statements.filter((n) => ts.isFunctionDeclaration(n) && names.includes(n.name?.text))
    .map((n) => n.getText(ast)).join("\n") + `\nexport { ${names.join(", ")} };`;
}
const patientFile = root + "components/patient-my-care.tsx";
const doctorFile = root + "components/clinician-consultation-presentation.tsx";
// Execute the actual component declarations, without exporting new production APIs,
// loading an adapter or changing the existing provider/route harness.
const patient = evaluate(functions(patientFile, ["AppointmentAnchor", "CareLoading", "StateLabel"]), {
  ...presentation, ...dates, ...avatar, ...neutral, styles, Link, Icon,
});
const doctor = evaluate(functions(doctorFile, ["ConsultationIdentity", "ClinicalTimestamp"]), {
  ...presentation, ...dates, ...neutral, styles, Link, Icon, useLocale,
});
const appointment = Object.freeze({ id: "own-logistics", doctor: "د. مريم Recorded Doctor", specialty: "Cardiology", clinic: "Recorded clinic عيادة", startAt: "2026-10-29T20:30:00Z", timeZone: "Africa/Cairo", state: "BOOKED" });
function renderPatient(extra = {}) {
  return renderToStaticMarkup(React.createElement(patient.AppointmentAnchor, {
    c: copy[locale], locale, appointment, loading: false, error: false,
    sessionRecovery: false, retry: () => { throw Error("render must not retry"); }, translate, ...extra,
  }));
}
function renderDoctor(extra = {}) {
  return renderToStaticMarkup(React.createElement(doctor.ConsultationIdentity, {
    patientName: "Recorded patient مريض", providerName: "Recorded doctor", clinicName: "Recorded clinic",
    startAt: appointment.startAt, timeZone: appointment.timeZone, state: "OPEN", bookingId: "permitted-visit", ...extra,
  }));
}

test("Patient overview renders locale-specific 12-hour periods and both Cairo fold offsets, with no duration inference", () => {
  for (locale of ["en", "ar"]) {
    for (const [startAt, offset] of [["2026-10-29T20:30:00Z", "UTC+03:00"], ["2026-10-29T21:30:00Z", "UTC+02:00"]]) {
      const html = renderPatient({ appointment: { ...appointment, startAt } });
      assert.ok(html.includes(locale === "ar" ? "11:30 م" : "11:30 pm"));
      assert.ok(html.includes(offset));
      assert.ok(html.includes(dates.careDate(startAt, "Africa/Cairo", locale)));
      assert.ok(!html.includes("23:30"));
      assert.ok(!html.includes("endAt"));
    }
  }
});
test("Patient date follows the event zone across midnight and seasons, independent of browser zone", () => {
  for (locale of ["en", "ar"]) {
    for (const [startAt, zone, clock] of [
      ["2026-11-05T22:30:00Z", "Africa/Cairo", locale === "ar" ? "12:30 ص" : "12:30 am"],
      ["2026-07-01T12:00:00Z", "Africa/Cairo", locale === "ar" ? "3:00 م" : "3:00 pm"],
      ["2026-11-05T22:30:00Z", "Asia/Kolkata", locale === "ar" ? "4:00 ص" : "4:00 am"],
    ]) {
      const html = renderPatient({ appointment: { ...appointment, startAt, timeZone: zone } });
      assert.ok(html.includes(clock), `${locale} ${zone} ${clock}`);
      assert.ok(html.includes(dates.careDate(startAt, zone, locale)));
      assert.ok(!/[٠-٩]/u.test(html));
    }
  }
});
test("Patient render suppresses stale identities, links, status and metadata during loading or denied/read error", () => {
  const sensitive = { ...appointment, id: "DENIED-ID-CANARY", doctor: "WRONG-PATIENT-CANARY", clinic: "PRIVATE-CLINIC-CANARY" };
  for (locale of ["en", "ar"]) {
    for (const flags of [{ loading: true }, { error: true }, { error: true, sessionRecovery: true }]) {
      const html = renderPatient({ appointment: sensitive, ...flags });
      assert.ok(!html.includes("CANARY"), "including hidden DOM, attributes and accessible labels");
      assert.ok(!html.includes("/patient/appointments/"));
      assert.ok(!html.includes(copy[locale].booked));
      assert.ok(html.includes(flags.loading ? copy[locale].loading : copy[locale].error));
    }
    const absent = renderPatient({ appointment: undefined });
    assert.ok(absent.includes(copy[locale].empty));
    assert.ok(!absent.includes("/patient/appointments/"));
  }
});
test("Permitted Patient projection retains full recorded identity, exact navigation and booking boundary; missing names are not fabricated", () => {
  for (locale of ["en", "ar"]) {
    const html = renderPatient();
    assert.ok(html.includes(appointment.doctor));
    assert.ok(html.includes(appointment.clinic));
    assert.ok(html.includes('href="/patient/appointments/own-logistics"'));
    assert.ok(html.includes(copy[locale].bookingBoundary));
    const unknown = renderPatient({ appointment: { ...appointment, doctor: null, specialty: null, clinic: null } });
    for (const key of ["doctorUnavailable", "specialtyUnavailable", "clinicUnavailable"]) assert.ok(unknown.includes(copy[locale][key]));
    assert.ok(!unknown.includes(appointment.doctor));
  }
});
test("Doctor header keeps professional 24-hour date/offset, OPEN/CLOSED semantics and exact existing Back route", () => {
  for (locale of ["en", "ar"]) {
    for (const state of ["OPEN", "CLOSED"]) {
      const html = renderDoctor({ state });
      assert.ok(html.includes("23:30"));
      assert.ok(html.includes("UTC+03:00"));
      assert.ok(!html.includes("11:30"));
      assert.ok(html.includes(translate(state === "OPEN" ? "Consultation open" : "Closed visit")));
      assert.ok(html.includes('href="/doctor/consultation/permitted-visit"'));
      assert.ok(html.includes(translate("Back to consultation")));
      assert.ok(html.includes("Recorded patient مريض"));
      assert.ok(!html.includes("SIGNED_RELEASED"));
    }
  }
});
test("All critical slice copy is already authored in Arabic; no new fallback key or translated recorded identity", () => {
  for (const key of ["nextAppointment", "booked", "opened", "viewDetails", "doctorUnavailable", "specialtyUnavailable", "clinicUnavailable", "bookingBoundary", "loading", "loadingContext", "error", "errorContext", "empty", "emptyContext", "sessionRecovery", "refreshSession", "loadAgain"]) {
    assert.ok(copy.ar[key]);
    assert.notEqual(copy.ar[key], copy.en[key]);
  }
  for (const key of ["Patient and visit", "Consultation open", "Closed visit", "Back to consultation", "Cairo time", "Coordinated Universal Time"]) assert.ok(dictionary[key], key);
});
test("Patient presentation is bounded; all source preparation and entire Doctor files stay exact main", () => {
  const source = read(patientFile), ast = ts.createSourceFile(patientFile, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const permitted = ["AppointmentAnchor", "CareScreen", "NextForYou", "CareShortcuts", "CareIndex"];
  const others = ast.statements.filter(n => !ts.isImportDeclaration(n) && !(ts.isFunctionDeclaration(n) && permitted.includes(n.name?.text))).map(n => n.getText());
  others.splice(1, 0, 'type ScreenState = "ready" | "loading" | "empty" | "error" | "uncertain";');
  assert.equal(sha256(JSON.stringify(others)), "15c00883e48f79d9e8a86554531876c588af3bc9bb3fec60f0821d7a26caaa43");
  const care = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === "CareScreen");
  assert.equal(sha256(JSON.stringify(care.body.statements.filter(n => !ts.isReturnStatement(n)).map(n => n.getText())
    .map(n => n === 'const state = useDemoTestScenario(api.mode === "demo");'
      ? 'const [preview, setPreview] = useState<ScreenState>("ready");' : n)
    .flatMap(n => n.startsWith("const appointments =") ? [n, 'const state = api.mode === "demo" ? preview : "ready";'] : [n]))), "ee62c4b41b00a5dca70a26001b83f2e9c6d0e99be31678e7d27551d54a8874a7");
  // Preserve the entire inherited projection/task/timestamp code; only the new
  // disclosure and its React imports are excluded from this historical digest.
  const inheritedDoctor = read(doctorFile).split("\n// Package A presentation disclosure;")[0]
    .replace(", useLayoutEffect, type ReactNode", "");
  assert.equal(sha256(inheritedDoctor), "8f7f12f5395ad41e86ca0c25c7368484be1e3183f208317b22a11684ad7c2e9e");
  assert.equal(sha256(read(root + "components/clinician-consultation.module.css")), "3f139ece2068afad2cf36d28e9af9e62d48d8976e00f4b32c32371fdde03deb6");
});
test("Neutral display components import only React types and local CSS; no hooks, request, storage, policy or clinical dependency", () => {
  const file = root + "components/v2/read-context.tsx", source = read(file);
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = ast.statements.filter(ts.isImportDeclaration).map((n) => n.moduleSpecifier.text);
  assert.deepEqual(imports, ["react", "./read-context.module.css"]);
  assert.doesNotMatch(source, /\b(fetch|localStorage|sessionStorage|useEffect|useState|useContext)\b/);
});
test("Scoped CSS appends only new view treatment; existing global/other-surface rules are preserved", () => {
  for (const name of ["patient-my-care.module.css", "clinician-consultation.module.css"]) {
    const path = root + "components/" + name;
    assert.equal(sha256(read(path).slice(0, baseline[path].characters)), baseline[path].sha256);
  }
  const css = read(root + "components/v2/read-context.module.css");
  assert.doesNotMatch(css, /prefers-color-scheme|@font-face|https?:|:root/);
});
test("Combined helper retains both Patient12h surfaces and exact protected professional block", () => {
  const source = read("scripts/support/ui-staging-time-browser.mjs");
  assert.ok(source.includes('locale === "ar" ? "11:30 م" : "11:30 pm"'));
  for (const assertion of ["data-appointment-endpoint", "consequential booking history remains24h", "attendance timestamp remains24h", "each clock and its period remain together at200%", "denied synthetic payload/reference absent", "time display must not issue commands", "list caller remains default"]) assert.ok(source.includes(assertion), assertion);
  const professional = source.slice(source.indexOf("    const clinician = await clinicianMasterPage"), source.indexOf("  console.log("));
  assert.equal(sha256(professional), "8d0664648f994efc0b0d09816bea2d3149b27d3cae513384c59afce16010b5b3");
});

const index = evaluate(functions(patientFile, ["CareIndex"]), { styles, Link, Icon });
test("Care index separates retrieval from released-source claims and preserves each mode's destinations", () => {
  for (locale of ["en", "ar"]) {
    const render = extra => renderToStaticMarkup(React.createElement(index.CareIndex, {
      c: copy[locale], summaryHref: "/patient/summaries", hasSummary: false, hasFollowUp: false, mode: "live", loading: false, ...extra,
    }));
    const live = render({});
    for (const href of ["/patient/appointments", "/patient/summaries", "/patient/follow-up", "/patient/history"]) assert.ok(live.includes(`href="${href}"`));
    assert.ok(live.includes(copy[locale].notIntegrated));
    assert.ok(!live.includes(copy[locale].readSummaryContext));
    assert.ok(!live.includes('href="/patient/medications"') && !live.includes('href="/patient/laboratory"'));
    const demo = render({ summaryHref: "/patient/record", mode: "demo", hasSummary: true, hasFollowUp: true });
    for (const href of ["/patient/record", "/patient/follow-up", "/patient/medications", "/patient/laboratory"]) assert.ok(demo.includes(`href="${href}"`));
    assert.ok(demo.includes(copy[locale].readSummaryContext) && demo.includes("data-care-context"));
    const pending = render({ summaryHref: "/patient/record", mode: "demo", hasSummary: true, hasFollowUp: true, loading: true });
    assert.ok(!pending.includes(copy[locale].readSummaryContext) && !pending.includes("data-care-context"));
    assert.ok(pending.includes(copy[locale].loadingContext));
  }
});

let path = "/patient", role = "PATIENT", mode = "demo", sessionMode = "demo";
const shellSource = read(root + "components/portal-shell.tsx");
const shellAST = ts.createSourceFile("shell.tsx", shellSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const optInExports = evaluate(read(root + "components/v2/demo-v2/presentation-opt-in.ts"));
const DemoV2Router = ({ path: routePath }) => React.createElement("div", { "data-demo-v2-router": routePath }, "Demo V2 Router");
const shell = evaluate(shellAST.statements.filter(n => !ts.isImportDeclaration(n)).map(n => n.getText()).join("\n"), {
  Link, Icon, BrandLogo, DemoV2Router,
  isDemoV2QueryActive: optInExports.isDemoV2QueryActive,
  resolveDemoV2PresentationOptIn: optInExports.resolveDemoV2PresentationOptIn,
  care: styles, styles, v2: styles, recovery: styles, FrontendV2ThemeSwitch: () => null, myCareCopy: copy, accountName: presentation.accountName,
  LanguageSwitch: () => React.createElement("span", null, "Language control"),
  usePathname: () => path, useLocale, useState: React.useState, useEffect: React.useEffect,
  useApp: () => ({ api: { mode }, session: { role, name: "Permitted account", mode: sessionMode } }),
});
const renderShell = patientMyCareV2 => renderToStaticMarkup(React.createElement(shell.PortalShell, {
  patientMyCareV2, onRoleChange: async () => { throw Error("render must never switch workspaces"); }, onLogout: () => { throw Error("render must never log out"); }, toast: "", onDismiss: () => {},
}, React.createElement("article", null, "Permitted content")));
test("Presentation requires explicit opt-in, exact PATIENT role and exact route; every other default is identical", () => {
  sessionMode = mode;
  for (locale of ["en", "ar"]) for (mode of ["demo", "live"]) for (role of ["PATIENT", "CLINICIAN", "PHARMACY_STAFF", "LAB_STAFF", "ADMIN"]) for (path of ["/patient", "/patient/appointments", "/patient/", "/doctor/schedule"]) {
    sessionMode = mode;
    const plain = renderShell(false), opted = renderShell(true);
    assert.ok(plain.includes('data-clean-room-brand="true"') && opted.includes('data-clean-room-brand="true"'));
    assert.ok(plain.includes('aria-hidden="true"') && plain.includes(locale === "ar" ? "إيجي هيلث" : "EgyHealth") && plain.includes("360"));
    assert.ok(!plain.includes("data-dp02-logo") && !plain.includes("/brand/dp02/"));
    assert.equal(plain.includes("data-workspace-switch"), mode === "demo");
    assert.ok(!plain.includes("data-demo-utility"));
    const footer = plain.match(/<footer[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer && !footer.includes("data-workspace-switch") && !footer.includes("Demo options"));
    assert.ok(!plain.includes("data-patient-my-care-v2"));
    if (role !== "PATIENT" || path !== "/patient") assert.equal(opted, plain);
    else {
      assert.ok(opted.includes("data-patient-my-care-v2"));
      assert.ok(!opted.includes("data-bottom-navigation"));
      assert.ok(opted.includes('href="/patient"') && opted.includes('href="/patient/discover"'));
      assert.ok(opted.includes('href="/patient/settings"') && opted.includes('href="#main"'));
      assert.ok(opted.includes(copy[locale].signOut) && opted.includes("Language control"));
      assert.ok(!opted.includes('class="secondary"'));
    }
  }
});

test("PortalShell AST binds DemoV2Router positively only for dual Demo and fails closed for Live or mixed modes", () => {
  assert.equal(typeof DemoV2Router, "function", "DemoV2Router must be bound in AST evaluation");
  const prevPreview = process.env.EH_UI_PREVIEW_DEMO_ONLY;
  const prevLive = process.env.EH_UI_LIVE_CONFIGURED;
  try {
    process.env.EH_UI_PREVIEW_DEMO_ONLY = "1";
    process.env.EH_UI_LIVE_CONFIGURED = "0";
    for (role of ["PATIENT", "CLINICIAN", "PHARMACY_STAFF", "LAB_STAFF", "ADMIN"]) {
      path = role === "CLINICIAN" ? "/doctor" : role === "PHARMACY_STAFF" ? "/pharmacy" : role === "LAB_STAFF" ? "/laboratory" : role === "ADMIN" ? "/admin" : "/patient";
      mode = "demo";
      sessionMode = "demo";
      const positive = renderShell(true);
      assert.ok(positive.includes(`data-demo-v2-router="${path}"`), `Expected DemoV2Router handoff for ${role}`);
      for (const [apiM, sessM] of [["live", "live"], ["live", "demo"], ["demo", "live"]]) {
        mode = apiM;
        sessionMode = sessM;
        const negative = renderShell(true);
        assert.ok(!negative.includes("data-demo-v2-router"), `Mixed/Live (${apiM}/${sessM}) must never mount DemoV2Router`);
      }
    }
  } finally {
    if (prevPreview === undefined) delete process.env.EH_UI_PREVIEW_DEMO_ONLY;
    else process.env.EH_UI_PREVIEW_DEMO_ONLY = prevPreview;
    if (prevLive === undefined) delete process.env.EH_UI_LIVE_CONFIGURED;
    else process.env.EH_UI_LIVE_CONFIGURED = prevLive;
    mode = "demo";
    sessionMode = "demo";
  }
});

test("Visual Recovery pins the reviewed shell and leaves the inherited shared CSS prefix byte-exact", () => {
  assert.equal(sha256(shellSource), "a59ed289373b1623e5add573898a48036984cacedf02d1a4d4cc9f0e5c69bb56");
  assert.equal(sha256(read(root + "components/portal-shell.module.css").slice(0,4671)), "a17947877e71c51799d6d28f9faf1784ca7fe968430f876a0c39d24cff3775da");
});
