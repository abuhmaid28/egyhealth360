# Current status

CURRENT AUTHORITATIVE delivery snapshot (refreshed against GitHub under Issue `#238` / `G2-F7`). Mutable executor availability, task authorization, and exact-head CI state follow controlling GitHub Issues and [FOUNDATION_CHARTER](FOUNDATION_CHARTER.md).

## Verified `main` baseline & active tracks

- **Pinned `main` baseline:** `decf97988f914e38ac7f9c23f71a1556a88949bb` / tree `a77f4292da3e48dc85944877c290b98837923bb8` ([PR #233](https://github.com/abuhmaid28/egyhealth360/pull/233) M25 pre-activation Care Journey hardening merged `2026-11-30T01:24:39Z`; post-merge Bootstrap CI [`46334716635`](https://github.com/abuhmaid28/egyhealth360/actions/runs/46334716635) **8/8 `success`**).
- **Toolchain & schema inventory on `main`:** Node **24.22.3** ([PR #222](https://github.com/abuhmaid28/egyhealth360/pull/222) `942945db`), pnpm **10.34.6**, Next.js **16.4.6** ([PR #234](https://github.com/abuhmaid28/egyhealth360/pull/234)), React **19.3.0**, TypeScript **5.9.3**, NestJS **11.2.7**, Prisma **7.10.0**, PostgreSQL **18.6**. Database owns **63 Prisma domain models, 25 migrations (`M01`–`M25`), 82 OpenAPI paths**. [Architecture](ARCHITECTURE.md), [data inventory](DATA_MODEL.md), [API](API.md).
- **Controlling executor pool (2 December 2026):** Per [Issue #198 comment #7333138227](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7333138227), operations run **Antigravity-only** (**1** Antigravity Remote + **1** Antigravity Local; Codex Cloud/Local unavailable).
- **Active — `G2-F7` clean-room Frontend V2 overlay ([Issue #238](https://github.com/abuhmaid28/egyhealth360/issues/238)):** Draft PR on `task/g2-f7-clean-room-frontend-v2` (sole writer: Antigravity Remote; independent reviewer: Antigravity Local), scoped strictly to the **123-path** (`74 F / 3 T / 41 Q / 5 D`) clean-room allowlist reconciled in [Issue #236](https://github.com/abuhmaid28/egyhealth360/issues/236) from accepted `#225` (`1a0b4af5`) and `#220` (`c0561b0b`). Keep PR **OPEN / DRAFT / UNMERGED**; no merge, preview publication, or clinical activation is authorized.
- **Open review track — `G2-B8` / PKG-3A ([Issue #235](https://github.com/abuhmaid28/egyhealth360/issues/235), [Draft PR #237](https://github.com/abuhmaid28/egyhealth360/pull/237)):** `403790ce9ebf7bf977862a2364a96377cb849a6a` (one test path `tests/integration/care-journey-least-privilege-parity.test.mjs`, Bootstrap CI [`46343975224`](https://github.com/abuhmaid28/egyhealth360/actions/runs/46343975224) **8/8 `success`**, `1313/1313` in `postgres`). Scientific findings: `D-F4a-1` source-factory parity `FALSIFIED` under tested restricted principals; `D-F4a-2` test-local advisory boundary supported with full mixed-protocol closure `INCONCLUSIVE`. Independent Review A (`PASS_WITH_FINDINGS`) recorded at [#235#issuecomment-7449570761](https://github.com/abuhmaid28/egyhealth360/issues/235#issuecomment-7449570761); Review B (Antigravity Local) pending; F4a acceptance on **HOLD**.

## Product and accepted implementation

EgyHealth 360 is a synthetic graduation healthcare platform connecting patient access, discovery, booking, consultation, prescriptions, diagnostics, pharmacy and follow-up, with later longitudinal continuity and bounded explainable HTN research. Five workspaces share one platform: Patient, Clinician, Pharmacy, Laboratory and Admin. Scope approval is not delivery approval.

**Accepted complete:** M0, M1, M2, V3-G0, V3-I1, V3-I2, the V3-I3 contract, I3 Slice 1 (medication catalog + prescription source lifecycle), I3 Slice 2 (pharmacy routing + full-item dispensing), and dormant/pre-activation dark Care Journey migrations `M23`–`M25` (zero runtime/API activation). **Overall I3 is incomplete.** [Roadmap and completion evidence](IMPLEMENTATION_ROADMAP.md).

## Live, Demo, and preserved boundaries

- **API & Clinical Boundaries:** The `82`-path OpenAPI contract is preserved (`/api/v1/pharmacies/context` remains absent). Pharmacy stays **synthetic Demo only**; Live Pharmacy remains **unavailable** (zero `/api/v1/pharmacies/context` calls); Laboratory remains **Future / Concept / Not Live**; Admin remains operational/public directory only. Accepted `ClinicianPatientAssignment`, wrong-patient privacy, immutable history, and separate consultation/documentation/follow-up/close actions remain binding.
- **Pre-final hosting & protected domain:** Pre-final staging (`Browser → Vercel Next.js → same-origin /api/v1 rewrite → Vercel NestJS API → Neon PostgreSQL 18`) has no verified exact-main cloud parity; **protected final domain `egyhealth360.vercel.app` remains reserved and unchanged**.
- **Clean-room Preview isolation (`G2-F6` / `G2-F7`):** [SAFE_DEMO_PREVIEW_DEPLOYMENT.md](SAFE_DEMO_PREVIEW_DEPLOYMENT.md) documents `EH_PREVIEW_DEMO_ONLY=1` fail-closed isolation, 6 security headers (`X-Frame-Options: DENY`, `CSP: frame-ancestors 'none'`, `X-Robots-Tag`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), and explicit 404 route guards. Preview hosting remains **HOLD** until separate authorization and project-level Vercel protection.
- **Preserved known limitations & open gates (`#220` / `#225` / `#236`):**
  - `AP05` historical `#158` artwork rights remain **UNVERIFIED**; all `12` restricted DP02/WebP blobs are absent from `main` and the `G2-F7` candidate tree/ancestry, and all `95` historical screenshot PNGs (`17` `#135` slice PNGs + `78` `docs/visual-evidence/135/**` PNGs) remain **excluded** (`EXCLUDE`/`X`). Technical exclusion is not rights clearance.
  - `AP03` physical device / screen-reader / assistive-technology validation remains **`NOT_RUN`**.
  - Reset warning toast visibility on logout (`V2DemoShell` → `V2EntryGateway` unmount) and `PatientMyCare`/system theme hydration remain **deferred**.
  - Synthetic mock data is **not** a real clinical confidentiality boundary.
  - `F06/E2` remains **NO-GO**; clinical activation, Live Pharmacy, Laboratory Live, public release, and production deployment remain **NO-GO / HOLD**.

## Fast reading path and truth maintenance

1. [AGENTS](../AGENTS.md), then current GitHub authorization and `#198` controlling amendments.
2. This file.
3. [Stable charter](FOUNDATION_CHARTER.md) + [source classification index](SOURCE_OF_TRUTH.md) + [workspace preflight guide](TASK_WORKSPACE_PREFLIGHT.md) + [primary AI handover](PRIMARY_AI_OWNERSHIP_HANDOVER.md).
4. For Product UX: [UX_FOUNDATION](UX_FOUNDATION.md) → [USER_JOURNEYS](USER_JOURNEYS.md) → [UX_DECISION_REGISTER](UX_DECISION_REGISTER.md); [inventory](PRODUCT_UX_INVENTORY.md) supplies evidence.
5. For Stage 3: [INFORMATION_ARCHITECTURE](INFORMATION_ARCHITECTURE.md) → [IA_SITEMAPS](IA_SITEMAPS.md) → [IA_DECISION_REGISTER](IA_DECISION_REGISTER.md) → [IA_VALIDATION](IA_VALIDATION.md).
6. For Content/Arabic: [CONTENT_SYSTEM](CONTENT_SYSTEM.md) → [ARABIC_UX](ARABIC_UX.md) → [TERMINOLOGY_GLOSSARY](TERMINOLOGY_GLOSSARY.md) → [CONTENT_DECISION_REGISTER](CONTENT_DECISION_REGISTER.md) → [CONTENT_VALIDATION](CONTENT_VALIDATION.md).
7. For Brand Research: [BRAND_RESEARCH](BRAND_RESEARCH.md) → [BRAND_REFERENCE_MAP](BRAND_REFERENCE_MAP.md) → [BRAND_STRATEGY](BRAND_STRATEGY.md) → [BRAND_EXPLORATION_BRIEF](BRAND_EXPLORATION_BRIEF.md) → [BRAND_DECISION_REGISTER](BRAND_DECISION_REGISTER.md) → [BRAND_RESEARCH_VALIDATION](BRAND_RESEARCH_VALIDATION.md).
8. For the preserved Patient foundation: [owner handoff](ui-reference/README_START_HERE.md) → [specification](ui-reference/PREMIUM_SYNTHESIS_SPEC.md) → [execution prompt](ui-reference/CODEX_PROMPT.md) → [implementation evidence](ui-reference/PATIENT_MY_CARE_IMPLEMENTATION.md).
9. For the active Clinician slice: [master spec](ui-reference/CLINICIAN_ACTIVE_CONSULTATION_MASTER_SPEC.md) → [execution contract](ui-reference/CLINICIAN_ACTIVE_CONSULTATION_CODEX_PROMPT.md) → [original evidence/resolutions](ui-reference/CLINICIAN_ACTIVE_CONSULTATION_IMPLEMENTATION.md) → [current premium pass](ui-reference/CLINICIAN_PATIENT_DNA_PREMIUM.md).
10. For Safe Demo Preview isolation & AP05 exclusion: [SAFE_DEMO_PREVIEW_DEPLOYMENT](SAFE_DEMO_PREVIEW_DEPLOYMENT.md).

[PROJECT](PROJECT.md) supplies context; milestone reports and screenshots are historical evidence. Health verdict `B — HEALTHY WITH NON-BLOCKING DEBT` ([FOUNDATION_REBOOT_V2_AUDIT](FOUNDATION_REBOOT_V2_AUDIT.md)) remains preserved; CI is technical evidence, never Product/UX/Design approval.
