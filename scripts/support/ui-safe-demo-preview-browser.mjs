/** Build & browser verification for isolated EH_PREVIEW_DEMO_ONLY=1 preview with AP05 clean-room asset exclusion. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { myCareDemoState } from "./ui-my-care-browser.mjs";

// Historical #158 asset provenance; all 12 paths must return HTTP 404 on GET and HEAD.
const excludedAssetHashes = {
  "/visual-recovery/care-encounter.webp": "ee37f8f323246d28fc0b5b2c7b98fc2b98b12552bd8ff5ec49eba32449af5b9e",
  "/visual-recovery/mariam.webp": "8f4d04fe4e1f1f41c2a46be8faac78740dbda52121c06e47ceb09e79d4c03dfb",
  "/visual-recovery/omar.webp": "d596fe12701029829d574fd6d226f4bcefefa2fec19148c7850fbe933d09f156",
  "/visual-recovery/sara.webp": "ae1d2d5a8c19c1b7d6b2f5cf0f31387b92c3974f5deed2c6f279d2a8a6b27541",
  "/brand/dp02/compact-ar-dark.svg": "bbed526c401f31fefdd1b98d8ab62c64663f2b03b1b8b0ef24a5f81498ea922d",
  "/brand/dp02/compact-ar-light.svg": "d83098460ac57d43801314dd5a8f96fa40b72268ae27893b302a0661e8ca89ff",
  "/brand/dp02/compact-en-dark.svg": "6ad7f9b61b1a43308e16e8d0a6a4bf80c389bac29d46d292eef938af8e2120c3",
  "/brand/dp02/compact-en-light.svg": "e49f02c9e4a7619ca8265d9d01e8e8a3b52176ec4654658b72e2cac6bf60b887",
  "/brand/dp02/primary-ar-dark.svg": "f96e38a2a6e1e7273edd57b8e98005f28b0894efa03ffba41ef2c0394a5196da",
  "/brand/dp02/primary-ar-light.svg": "76d14637666b2d9aadbdc211223454c3f216bff38927c11577ed4d77abce4fa4",
  "/brand/dp02/primary-en-dark.svg": "eaa33073140aff82d87d34e134157671f7f8d38ac625618a26b69978641bddd5",
  "/brand/dp02/primary-en-light.svg": "f6935c1441d2e68092109425d31f707621f6ec33b405d6ceb00fc0876f53b54e",
};

const untrustedNegativePaths = [
  "/brand/dp02/untrusted.svg",
  "/brand/other/missing.png",
  "/visual-recovery/untrusted.webp",
  "/visual-recovery/arbitrary.png",
  "/v2-foundation/hero.webp",
];

// 1. Verify Next build output has zero /api/v1 rewrites.
const routes = JSON.parse(readFileSync("apps/web/.next/routes-manifest.json", "utf8"));
const rewrites = Array.isArray(routes.rewrites)
  ? routes.rewrites
  : Object.values(routes.rewrites).flat();
assert.equal(rewrites.length, 0, "Preview build must have zero /api/v1 rewrites");

const origin = "http://127.0.0.1:3111";
const shotDir = process.env.UI_PREVIEW_SCREENSHOT_DIR
  ? resolve(process.env.UI_PREVIEW_SCREENSHOT_DIR)
  : null;
if (shotDir) await mkdir(shotDir, { recursive: true });

const server = spawn(
  process.execPath,
  [
    "apps/web/node_modules/next/dist/bin/next",
    "start",
    "apps/web",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3111",
  ],
  {
    env: {
      ...process.env,
      VERCEL: "1",
      EH_PREVIEW_DEMO_ONLY: "1",
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

let logs = "";
server.stdout.on("data", (d) => (logs += d));
server.stderr.on("data", (d) => (logs += d));

let browser;
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(origin);
      if (r.ok) {
        assert.equal(r.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
        assert.equal(r.headers.get("x-content-type-options"), "nosniff");
        assert.equal(r.headers.get("referrer-policy"), "no-referrer");
        assert.equal(r.headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
        assert.equal(r.headers.get("x-frame-options"), "DENY");
        assert.equal(r.headers.get("content-security-policy"), "frame-ancestors 'none'");
        ready = true;
        break;
      }
    } catch {
      /* Startup wait */
    }
    await new Promise((done) => setTimeout(done, 150));
  }
  assert.ok(ready, logs);

  // 2. Verify all 12 excluded #158 assets AND untrusted paths return HTTP 404 on GET and HEAD.
  for (const path of [...Object.keys(excludedAssetHashes), ...untrustedNegativePaths]) {
    for (const method of ["GET", "HEAD"]) {
      const res = await fetch(origin + path, { method, redirect: "manual" });
      assert.equal(res.status, 404, `Expected 404 for ${method} ${path}, got ${res.status}`);
    }
  }

  // Verify Next.js image optimization never serves excluded asset bytes.
  const optRes = await fetch(
    `${origin}/_next/image?url=${encodeURIComponent("/visual-recovery/care-encounter.webp")}&w=640&q=75`,
    { redirect: "manual" },
  );
  assert.notEqual(optRes.status, 200, "Image optimizer must never return 200 for excluded asset");

  browser = await chromium.launch({
    headless: true,
    ...(process.env.EH_UI_CHROMIUM ? { executablePath: process.env.EH_UI_CHROMIUM } : {}),
  });

  const shots = [];
  const checkRoute = async ({
    name,
    locale,
    theme,
    width,
    height = 900,
    route,
    role,
    expectGatewayHero = false,
    expectedInitials = [],
  }) => {
    const ctx = await browser.newContext({
      viewport: { width, height },
      colorScheme: theme,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const apiCalls = [];
    const external = [];
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== origin) {
        external.push(u.href);
        return r.abort();
      }
      if (u.pathname.startsWith("/api/")) {
        apiCalls.push(u.pathname);
        return r.abort();
      }
      return r.continue();
    });

    // Attempt tampered eh360-ui-mode="live" — must fail closed to Demo!
    const demoFixture = role ? myCareDemoState() : null;
    if (demoFixture && role) {
      demoFixture.session = {
        role,
        mode: "demo",
        name: role === "CLINICIAN" ? "Dr. Mariam Hassan" : demoFixture.session.name,
      };
    }
    await page.addInitScript(
      ({ locale, demoFixture }) => {
        globalThis.localStorage.setItem("eh360-locale", locale);
        globalThis.localStorage.setItem("eh360-ui-mode", "live");
        if (demoFixture) {
          globalThis.localStorage.setItem("eh360-ui-demo-v1", JSON.stringify(demoFixture));
        } else {
          globalThis.localStorage.removeItem("eh360-ui-demo-v1");
        }
      },
      { locale, demoFixture },
    );

    await page.goto(origin + route);
    if (role) {
      await page.locator(`[data-portal-shell="${role}"]`).waitFor();
    } else {
      await page.locator(".entry-mode-note").waitFor();
      assert.equal(await page.getByRole("textbox").count(), 0, "Zero Live credential inputs");
    }
    await page.evaluate(async () => {
      await globalThis.document.fonts.ready;
    });

    const metrics = await page.evaluate(async () => {
      const cleanBrands = [...globalThis.document.querySelectorAll("[data-clean-room-brand]")].map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          text: (el.innerText || "").trim(),
          dir: el.getAttribute("dir"),
          width: rect.width,
          height: rect.height,
        };
      });
      const mainImgs = [...globalThis.document.querySelectorAll("img")].map((img) => ({
        src: img.currentSrc || img.getAttribute("src"),
        complete: img.complete && img.naturalWidth > 0,
      }));
      const avatars = [...globalThis.document.querySelectorAll("[data-clean-room-avatar], [data-discovery-initials]")].map((el) =>
        (el.textContent || "").trim(),
      );
      const entryBg = (() => {
        const el = globalThis.document.querySelector('[aria-labelledby="entry-title"] > div[aria-hidden="true"]');
        return el ? globalThis.getComputedStyle(el).backgroundImage : "";
      })();
      const entryHeroSvgCount = globalThis.document.querySelectorAll('[aria-labelledby="entry-title"] svg').length;
      return {
        dir: globalThis.document.documentElement.getAttribute("dir"),
        scrollWidth: globalThis.document.documentElement.scrollWidth,
        innerWidth: globalThis.innerWidth,
        dp02Count: globalThis.document.querySelectorAll("[data-dp02-logo]").length,
        cleanBrands,
        mainImgs,
        avatars,
        entryBg,
        entryHeroSvgCount,
      };
    });

    assert.equal(metrics.dir, locale === "ar" ? "rtl" : "ltr", name);
    assert.ok(metrics.scrollWidth <= metrics.innerWidth + 1, `${name} overflow: ${metrics.scrollWidth} > ${metrics.innerWidth}`);
    assert.equal(metrics.dp02Count, 0, `${name} must not retain obsolete data-dp02-logo`);
    assert.ok(metrics.cleanBrands.length >= 1, `${name} missing clean-room brand mark`);
    assert.ok(
      metrics.cleanBrands.some((b) => b.width >= 100 && b.height >= 20 && b.text.includes("360")),
      `${name} invalid clean-room brand geometry: ${JSON.stringify(metrics.cleanBrands)}`,
    );
    assert.equal(
      metrics.mainImgs.filter((i) => i.src?.includes("/brand/dp02/") || i.src?.includes("/visual-recovery/")).length,
      0,
      `${name} must have zero DP02 or Visual Recovery images: ${JSON.stringify(metrics.mainImgs)}`,
    );
    assert.ok(
      metrics.mainImgs.every((i) => i.complete),
      `${name} has broken images: ${JSON.stringify(metrics.mainImgs)}`,
    );
    if (expectGatewayHero) {
      assert.doesNotMatch(metrics.entryBg, /care-encounter\.webp|url\(/, `${name} must not use restricted photo background`);
      assert.ok(metrics.entryHeroSvgCount >= 2, `${name} missing clean-room Gateway hero/preview SVGs`);
    }
    for (const expectedInitial of expectedInitials) {
      assert.ok(
        metrics.avatars.includes(expectedInitial),
        `${name} missing synthetic initials ${expectedInitial}: ${JSON.stringify(metrics.avatars)}`,
      );
    }
    assert.deepEqual(apiCalls, [], `${name} triggered /api calls`);
    assert.deepEqual(external, [], `${name} triggered external calls`);
    assert.deepEqual(errors, [], `${name} page errors`);

    if (shotDir) {
      const path = join(shotDir, `${name}.png`);
      await page.screenshot({ path, fullPage: true, animations: "disabled" });
      shots.push(path);
    }
    await ctx.close();
  };

  await checkRoute({
    name: "01-login-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/login",
    expectGatewayHero: true,
  });
  await checkRoute({
    name: "02-login-ar-dark-390",
    locale: "ar",
    theme: "dark",
    width: 390,
    route: "/login",
    expectGatewayHero: true,
  });
  await checkRoute({
    name: "03-patient-mycare-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/patient",
    role: "PATIENT",
  });
  await checkRoute({
    name: "04-patient-mycare-ar-dark-390",
    locale: "ar",
    theme: "dark",
    width: 390,
    route: "/patient",
    role: "PATIENT",
  });
  await checkRoute({
    name: "05-patient-discover-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/patient/discover",
    role: "PATIENT",
    expectedInitials: ["MH", "OK", "SA"],
  });
  await checkRoute({
    name: "06-patient-discover-ar-dark-320",
    locale: "ar",
    theme: "dark",
    width: 320,
    route: "/patient/discover",
    role: "PATIENT",
    expectedInitials: ["MH", "OK", "SA"],
  });
  await checkRoute({
    name: "07-patient-doctor-profile-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/patient/doctors/mariam-hassan",
    role: "PATIENT",
    expectedInitials: ["MH"],
  });
  await checkRoute({
    name: "08-doctor-schedule-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/doctor/schedule",
    role: "CLINICIAN",
  });
  await checkRoute({
    name: "09-doctor-schedule-ar-dark-390",
    locale: "ar",
    theme: "dark",
    width: 390,
    route: "/doctor/schedule",
    role: "CLINICIAN",
  });
  await checkRoute({
    name: "10-pharmacy-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/pharmacy",
    role: "PHARMACY_STAFF",
  });
  await checkRoute({
    name: "11-pharmacy-ar-dark-390",
    locale: "ar",
    theme: "dark",
    width: 390,
    route: "/pharmacy",
    role: "PHARMACY_STAFF",
  });
  await checkRoute({
    name: "12-laboratory-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/laboratory",
    role: "LAB_STAFF",
  });
  await checkRoute({
    name: "13-admin-en-light-1440",
    locale: "en",
    theme: "light",
    width: 1440,
    route: "/admin",
    role: "ADMIN",
  });

  console.log(
    JSON.stringify({
      ok: true,
      excludedAssets404: Object.keys(excludedAssetHashes).length,
      untrustedAssets404: untrustedNegativePaths.length,
      imageOptStatus: optRes.status,
      rewrites: 0,
      shots: shots.length,
    }),
  );
} finally {
  await browser?.close();
  const exited = server.exitCode === null ? new Promise((done) => server.once("exit", done)) : Promise.resolve();
  server.kill("SIGTERM");
  await exited;
}
