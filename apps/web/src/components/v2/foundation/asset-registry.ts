export type FoundationAssetRights = "OFL_FONT_REUSED" | "EXCLUDED_PUBLIC_AP05_PENDING";

export interface FoundationPublicAssetEntry {
  readonly path: string;
  readonly kind: "font" | "license";
  readonly rights: "OFL_FONT_REUSED";
  readonly previewOnly: false;
  readonly productionReady: true;
  readonly sourceRef: string;
}

export const FOUNDATION_PUBLIC_ASSETS: readonly FoundationPublicAssetEntry[] = [
  { path: "/fonts/inter-latin-variable.woff2", kind: "font", rights: "OFL_FONT_REUSED", previewOnly: false, productionReady: true, sourceRef: "#158" },
  { path: "/fonts/noto-sans-arabic-variable.woff2", kind: "font", rights: "OFL_FONT_REUSED", previewOnly: false, productionReady: true, sourceRef: "#158" },
  { path: "/fonts/my-care/plex-arabic-regular.ttf", kind: "font", rights: "OFL_FONT_REUSED", previewOnly: false, productionReady: true, sourceRef: "#158" },
  { path: "/fonts/my-care/plex-arabic-semibold.ttf", kind: "font", rights: "OFL_FONT_REUSED", previewOnly: false, productionReady: true, sourceRef: "#158" },
  { path: "/fonts/my-care/manrope.ttf", kind: "font", rights: "OFL_FONT_REUSED", previewOnly: false, productionReady: true, sourceRef: "#158" },
] as const;

export const EXCLUDED_AP05_ASSETS = [
  { path: "/brand/dp02/primary-en-light.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/primary-en-dark.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/primary-ar-light.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/primary-ar-dark.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/compact-en-light.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/compact-en-dark.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/compact-ar-light.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/brand/dp02/compact-ar-dark.svg", origin: "#158 DP02 SVG lockup", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room BrandLogo / FoundationBrandMark text & CSS geometry" },
  { path: "/visual-recovery/care-encounter.webp", origin: "#158 Visual Recovery scene", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room FoundationHeroVisual & Gateway/Login CSS geometry" },
  { path: "/visual-recovery/mariam.webp", origin: "#158 Visual Recovery portrait", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room synthetic initials avatar" },
  { path: "/visual-recovery/omar.webp", origin: "#158 Visual Recovery portrait", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room synthetic initials avatar" },
  { path: "/visual-recovery/sara.webp", origin: "#158 Visual Recovery portrait", publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING", replacement: "Clean-room synthetic initials avatar" },
] as const;

export const PRIVATE_EXCLUDED_ASSET_CLASSES = [
  {
    pattern: "art/*.webp | art/*.jpg",
    origin: "Private review archive (C2PA Media Services 1P derived)",
    publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING",
    replacement: "Clean-room FoundationHeroVisual & FoundationPortalEmblem inline TSX SVG geometry",
  },
  {
    pattern: "illustrations/*.svg | icons.js",
    origin: "Private review archive (#176 EXTERNAL_PUBLICATION_AP05_REVIEW_PENDING)",
    publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING",
    replacement: "Clean-room FoundationIcon & FoundationPortalEmblem inline TSX SVG components",
  },
  {
    pattern: "brand/dp02/*.svg | visual-recovery/*.webp",
    origin: "Excluded #158 preview assets (G2-F6 / #225 technical AP05 exclusion)",
    publicStatus: "EXCLUDED_PUBLIC_AP05_PENDING",
    replacement: "Clean-room BrandLogo / FoundationBrandMark, FoundationHeroVisual, and synthetic initials avatars",
  },
] as const;

const PERMITTED_PATHS = new Set<string>(FOUNDATION_PUBLIC_ASSETS.map((entry) => entry.path));

export function isPermittedPublicAssetPath(src: string): boolean {
  return PERMITTED_PATHS.has(src);
}

export function verifyPublicAssetPath(src: string): string {
  if (!PERMITTED_PATHS.has(src)) {
    throw new Error(`Disallowed public asset reference outside cleared manifest: ${src}`);
  }
  return src;
}
