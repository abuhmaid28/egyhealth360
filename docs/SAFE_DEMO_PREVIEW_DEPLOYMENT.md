# EgyHealth 360 — Protected Safe Synthetic Demo Preview Specification

Status: `CURRENT AUTHORITATIVE` (Superseding AP05 Clean-Room Exclusion Active under Issue `#225` / `G2-F6`) — Preview-only isolation specification and excluded-asset provenance record for `task/g2-f6-ap05-clean-room` (derived from accepted `#220` / `preview/egyhealth360-safe-demo`, [Draft PR #158](https://github.com/abuhmaid28/egyhealth360/pull/158) -> [Draft PR #155](https://github.com/abuhmaid28/egyhealth360/pull/155) `security/node24-lts-hardening`).
Superseding clean-room directive (`G2-F6` / `#225`): Excludes all 12 `#158` DP02 SVG lockups and Visual Recovery WebP assets from the release candidate tree and active public asset registry, replacing them with independently authored clean-room bilingual typography, CSS/SVG geometric marks, `FoundationHeroVisual`, and accessible synthetic initials avatars.
Historical `#158` provenance note: Under [PR #158 comment 7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813), those 12 assets were temporarily `OWNER-ATTESTED / PERMITTED FOR PREVIEW` (`2026-11-22T18:57:07Z`), while contributor IP assignment, outlined font proof, model release, and trademark clearance remained `UNVERIFIED IN REPO`. Technical exclusion in `G2-F6` removes them from the candidate tree without claiming third-party legal clearance for the historical `#158` artwork.
Scope boundary: **Access-protected synthetic browser-only Demo preview ONLY.** Does **NOT** grant independent third-party AP05 production/commercial clearance, contributor IP assignment verification, trademark clearance, `F06/E2` hosted E2E acceptance, Pharmacy Live mutation UI, Laboratory Live support, or `main` merge/production release.

---

## 1. Excluded `#158` Visual Asset Ledger & Preserved Historical Provenance

The 12 `#158` assets below are **deleted from the candidate tree** (`apps/web/public/brand/dp02/*` and `apps/web/public/visual-recovery/*` return HTTP `404` on GET/HEAD) and marked `EXCLUDED_PUBLIC_AP05_PENDING` in [`asset-registry.ts`](../apps/web/src/components/v2/foundation/asset-registry.ts). Their historical `#158` / `8c6ea268` digests are preserved solely as immutable provenance and negative-exclusion audit pins:

| Repository Path | Size (B) | Git Blob (`8c6ea268`) | SHA-256 Digest | Owner Attestation Classification | Creator / Third-Party License / Model Release / Trademark Evidence |
| :--- | :---: | :--- | :--- | :--- | :--- |
| `apps/web/public/brand/dp02/primary-en-light.svg` | `23,501` | `d07d0662f2bdd32f9ad68032726208b51fa00ab8` | `f6935c1441d2e68092109425d31f707621f6ec33b405d6ceb00fc0876f53b54e` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (formal contributor IP assignment, outlined font proof, & trademark clearance remain open for production AP05) |
| `apps/web/public/brand/dp02/primary-en-dark.svg` | `23,500` | `f209d89484e1c0656ee2e020170b36bf7b41cfe7` | `eaa33073140aff82d87d34e134157671f7f8d38ac625618a26b69978641bddd5` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/brand/dp02/primary-ar-light.svg` | `17,925` | `30e2f66388345f0863d29dd050429a6e826051a4` | `76d14637666b2d9aadbdc211223454c3f216bff38927c11577ed4d77abce4fa4` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/brand/dp02/primary-ar-dark.svg` | `17,924` | `4581e121783a9fc8db772908271e5cafd926fd04` | `f96e38a2a6e1e7273edd57b8e98005f28b0894efa03ffba41ef2c0394a5196da` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/brand/dp02/compact-en-light.svg` | `23,443` | `fef3558ca0480036f75fae100b75c19645f4f944` | `e49f02c9e4a7619ca8265d9d01e8e8a3b52176ec4654658b72e2cac6bf60b887` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/brand/dp02/compact-en-dark.svg` | `23,442` | `8bc86d976be762fdd94370ecc17c4e1b0583564f` | `6ad7f9b61b1a43308e16e8d0a6a4bf80c389bac29d46d292eef938af8e2120c3` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/brand/dp02/compact-ar-light.svg` | `17,867` | `06f934b606a2bd567ded9aa93951c1913e70c5b8` | `d83098460ac57d43801314dd5a8f96fa40b72268ae27893b302a0661e8ca89ff` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/brand/dp02/compact-ar-dark.svg` | `17,866` | `c7efc03902edd9989aa1a5197bb818bba3a80acb` | `bbed526c401f31fefdd1b98d8ab62c64663f2b03b1b8b0ef24a5f81498ea922d` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (open for production AP05) |
| `apps/web/public/visual-recovery/care-encounter.webp` | `114,946` | `f9703b68e94bcf02007c7fc524b6933c42e3d999` | `ee37f8f323246d28fc0b5b2c7b98fc2b98b12552bd8ff5ec49eba32449af5b9e` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (owner declared AI-generated in `6990564079`; zero independent chain-of-title or external license file on repo) |
| `apps/web/public/visual-recovery/mariam.webp` | `15,372` | `2259f1826fad64bd70475f1464fe8469a6822afc` | `8f4d04fe4e1f1f41c2a46be8faac78740dbda52121c06e47ceb09e79d4c03dfb` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (illustrative synthetic Demo portrait only; no independent model-release certificate on repo) |
| `apps/web/public/visual-recovery/omar.webp` | `18,274` | `1eb0a74f21cf746825874270b09b8c2dca4e3fce` | `d596fe12701029829d574fd6d226f4bcefefa2fec19148c7850fbe933d09f156` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (illustrative synthetic Demo portrait only; no independent model-release certificate on repo) |
| `apps/web/public/visual-recovery/sara.webp` | `19,268` | `e393b543688013ecdb38162fe1826d8581ccf2aa` | `ae1d2d5a8c19c1b7d6b2f5cf0f31387b92c3974f5deed2c6f279d2a8a6b27541` | `OWNER-ATTESTED / PERMITTED FOR PREVIEW` ([PR #158 #7083992813](https://github.com/abuhmaid28/egyhealth360/pull/158#issuecomment-7083992813)) | `UNVERIFIED IN REPO` (illustrative synthetic Demo portrait only; no independent model-release certificate on repo) |

- **Historical `#158` UI Restoration superseded by `G2-F6` (`#225`):** In `#158` (`8c6ea268`), [`brand-logo.tsx`](../apps/web/src/components/brand-logo.tsx), [`brand-logo.module.css`](../apps/web/src/components/brand-logo.module.css), [`demo-portrait.tsx`](../apps/web/src/components/v2/demo-portrait.tsx), and [`visual-recovery.module.css`](../apps/web/src/components/v2/visual-recovery.module.css) served the 12 assets above. Under `G2-F6` (`#225`), all 12 assets are excluded from the candidate tree and replaced with clean-room bilingual typography/CSS geometry, `FoundationHeroVisual`, and synthetic initials avatars.
- **Negative Asset Isolation Retained:** Explicit `404` route handlers remain at [`brand/[...slug]/route.ts`](../apps/web/app/brand/%5B...slug%5D/route.ts), [`visual-recovery/[...slug]/route.ts`](../apps/web/app/visual-recovery/%5B...slug%5D/route.ts), and [`v2-foundation/[...slug]/route.ts`](../apps/web/app/v2-foundation/%5B...slug%5D/route.ts) so all excluded `/brand/*`, `/visual-recovery/*`, and `/v2-foundation/*` paths return empty HTTP `404` (GET/HEAD) instead of catch-all HTML `200`.
- **Preserved Fonts & Historical Evidence:** Local `SIL OFL 1.1` font files/notices under `apps/web/public/fonts/` remain byte-identical (`0` deletions). All `78` historical screenshots under `docs/visual-evidence/135/**` remain preserved in historical `#154`/`#225` commits and are excluded (`EXCLUDE`/`X`) from the clean-room `main`-derived `G2-F7` tree.

---

## 2. Fail-Closed Demo-Only Hosting Isolation

1. **Build-Time Lock (`EH_PREVIEW_DEMO_ONLY=1`):** [`next.config.ts`](../apps/web/next.config.ts) forces `EH_UI_LIVE_CONFIGURED=0`, `EH_UI_PREVIEW_DEMO_ONLY=1`, zero `/api/v1/:path*` rewrites (`rewrites() === []`), and privacy/noindex response headers (`X-Robots-Tag: noindex, nofollow, noarchive`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`). Supplying non-empty `EH_UI_API_ORIGIN` together with `EH_PREVIEW_DEMO_ONLY=1` throws at build time.
2. **SSR & Client Session Fence:** [`app/[[...path]]/page.tsx`](../apps/web/app/%5B%5B...path%5D%5D/page.tsx), [`live-session.tsx`](../apps/web/src/components/live-session.tsx), and [`application.tsx`](../apps/web/src/components/application.tsx) force `mode(false) === "demo"` even if `localStorage("eh360-ui-mode")` is tampered to `"live"`, disable Live credential inputs and `onLive`/`chooseMode("live")`, and render `.entry-mode-note` in English and Arabic.

---

## 3. Protected Preview Publication Gates (Before Any Deployment)

Reference template: [`apps/web/vercel.preview.json`](../apps/web/vercel.preview.json) (not named `vercel.json` to prevent auto-binding existing projects).

- **Project Separation:** Brand-new isolated Vercel project targeting Root Directory `apps/web` ONLY (`0` reuse of `egyhealth360.vercel.app`, pre-final staging projects, or `apps/api`).
- **Access Protection Required:** Effective Vercel Deployment Protection / Password Protection must be enabled at the Vercel project level (`noindex` headers alone are insufficient).
- **Runtime & Environment:** Node `24.22.3`, Build Command `cd ../.. && pnpm --filter @egyhealth/ui build && EH_PREVIEW_DEMO_ONLY=1 pnpm --filter @egyhealth/web build`, `EH_PREVIEW_DEMO_ONLY=1`, and **ZERO** `EH_UI_API_ORIGIN`, `DATABASE_URL`, `AUTH_*`, or backend/DB credentials.
- **No Unapproved Activation:** `F06/E2`, Pharmacy Live mutations (`unavailable`), Laboratory Live (`FUTURE / NOT LIVE`), `main` merge, and production release remain **NO-GO**.

---

## 4. Provenance & Verification

- Inherited PR `#154` historical visual evidence (`docs/visual-evidence/135/**`, `78` PNGs) remains preserved in historical `#154`/`#225` commits and is excluded (`EXCLUDE`/`X`) from the clean-room `main`-derived `G2-F7` tree; clean-room integration coverage is maintained in [`ui-v2-combined-integration.test.mjs`](../tests/ui-v2-combined-integration.test.mjs) (and historically in [`ui-pharmacy-live.test.mjs` (historical #225)](https://github.com/abuhmaid28/egyhealth360/blob/1a0b4af54904c182035364354af4d70ed7627562/tests/ui-pharmacy-live.test.mjs)).
- Verified via [`ui-preview-safe-demo.test.mjs`](../tests/ui-preview-safe-demo.test.mjs), [`ui-safe-demo-preview-browser.mjs`](../scripts/support/ui-safe-demo-preview-browser.mjs), [`test-ui-deployment-browser.mjs`](../scripts/test-ui-deployment-browser.mjs), full `pnpm test`, and `pnpm test:ui:browser`.


## G2-F1 Clean-Room Reconstruction & Preview Hardening Additions

- **Historical `#158` Assets (Now Excluded in `G2-F6`):** The 12 `#158` visual assets listed in Section 1 were retained during `G2-F1`–`G2-F5` (`c0561b0b`) and are now **excluded** under `G2-F6` (`#225`). Existing OFL font families (`Inter`, `Noto Sans Arabic`, `IBM Plex Sans Arabic`, `Manrope`) under `apps/web/public/fonts/` remain preserved with their `SIL OFL 1.1` notices. Zero files are placed in `apps/web/public/v2-foundation/`, `apps/web/public/brand/dp02/`, or `apps/web/public/visual-recovery/`.
- **Excluded Private Archive Assets:** Un-cleared `art/*.{webp,jpg}` and `illustrations/*.svg` / `icons.js` from private review storage remain excluded from public Git (`EXCLUDED_PUBLIC_AP05_PENDING`); replaced by clean-room inline TSX SVG primitives (`apps/web/src/components/v2/foundation/`).
- **Additive Preview Hardening Controls (`EH_PREVIEW_DEMO_ONLY=1` / `VERCEL=1`):**
  - Negative 404 route handler `apps/web/app/v2-foundation/[...slug]/route.ts` (`GET`/`HEAD` HTTP `404`) and catch-all exclusion (`first === "v2-foundation"` -> `notFound()`).
  - Preview-only anti-frame HTTP headers in `apps/web/next.config.ts` (`X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`) alongside existing `X-Robots-Tag`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`.
  - Packaging exclusion file `apps/web/.vercelignore` blocking `.env*`, key/pem secrets, and local artifacts.
  - Strict dual-mode isolation (`api.mode === "demo" && session.mode === "demo"`) across `V2EntryGateway`, `V2DemoShell`, and five-portal Demo V2 components.

---

## G2-F6 (`#225`) AP05 Clean-Room Asset Exclusion

- **Candidate Tree Exclusion:** All 8 DP02 SVGs (`apps/web/public/brand/dp02/*.svg`) and 4 Visual Recovery WebPs (`apps/web/public/visual-recovery/*.webp`) are deleted from the `task/g2-f6-ap05-clean-room` candidate tree and rejected by `verifyPublicAssetPath` in [`asset-registry.ts`](../apps/web/src/components/v2/foundation/asset-registry.ts).
- **Clean-Room Replacements:**
  - `BrandLogo` ([`brand-logo.tsx`](../apps/web/src/components/brand-logo.tsx)) and `FoundationBrandMark` ([`visuals.tsx`](../apps/web/src/components/v2/foundation/visuals.tsx)) render an independently authored Violet × Apricot HTML/CSS geometric emblem and bilingual `EgyHealth 360` / `إيجي هيلث 360` wordmark.
  - [`V2EntryGateway.tsx`](../apps/web/src/components/v2/gateway/V2EntryGateway.tsx), [`application.tsx`](../apps/web/src/components/application.tsx), and [`visual-recovery.module.css`](../apps/web/src/components/v2/visual-recovery.module.css) eliminate all `care-encounter.webp` URLs and use `FoundationHeroVisual` + inline clean-room SVG/CSS geometry.
  - `FoundationPortrait` ([`visuals.tsx`](../apps/web/src/components/v2/foundation/visuals.tsx)) and `ProviderPortrait` ([`demo-portrait.tsx`](../apps/web/src/components/v2/demo-portrait.tsx)) render accessible clean-room synthetic initials without raster portraits.
- **Boundaries Preserved:** Technical exclusion removes the 12 unverified assets from the candidate tree; it does **not** establish third-party copyright, trademark, or model-release clearance for historical `#158` commits. Public release remains `HOLD`; `F06/E2` and clinical activation remain `NO-GO`.
