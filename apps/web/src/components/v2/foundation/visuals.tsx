import type { Locale } from "../../../lib/i18n/catalog";
import type { FoundationAppearance } from "./theme";

export function FoundationBrandMark({
  locale,
  appearance,
  variant = "primary",
  className,
}: {
  locale: Locale;
  appearance: FoundationAppearance;
  variant?: "primary" | "compact";
  className?: string;
}) {
  const ar = locale === "ar";
  const compact = variant === "compact";
  const light = appearance === "light";
  const box = compact ? 24 : 28;
  const ring = compact ? 12 : 14;
  const dot = compact ? 7 : 8;
  const halo = light ? "#ffffff" : "#171329";

  return (
    <span
      data-clean-room-brand="true"
      dir={ar ? "rtl" : "ltr"}
      role="img"
      aria-label="EgyHealth 360"
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: compact ? "0.4rem" : "0.52rem",
        inlineSize: "fit-content",
        maxInlineSize: "100%",
        lineHeight: ar ? 1.35 : 1.25,
        whiteSpace: "nowrap",
        letterSpacing: ar ? 0 : "-0.02em",
        fontWeight: 800,
        fontSize: compact ? (ar ? "0.9rem" : "0.94rem") : (ar ? "1rem" : "1.06rem"),
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-grid",
          placeItems: "center",
          inlineSize: `${box}px`,
          blockSize: `${box}px`,
          borderRadius: compact ? "7.5px" : "9px",
          flexShrink: 0,
          background: "linear-gradient(135deg, #6240b8 0%, #4e2fa1 100%)",
          border: "1.5px solid #6240b8",
          boxSizing: "border-box",
        }}
      >
        <span
          style={{
            display: "block",
            inlineSize: `${ring}px`,
            blockSize: `${ring}px`,
            borderRadius: "50%",
            border: `${compact ? 2 : 2.25}px solid #ffffff`,
            borderInlineEndColor: "#ffb88b",
            transform: "rotate(-20deg)",
            boxSizing: "border-box",
          }}
        />
        <span
          style={{
            position: "absolute",
            insetBlockStart: compact ? "-2.5px" : "-3px",
            insetInlineEnd: compact ? "-2.5px" : "-3px",
            inlineSize: `${dot}px`,
            blockSize: `${dot}px`,
            borderRadius: "50%",
            background: "#ffb88b",
            border: `1.5px solid ${halo}`,
            boxSizing: "border-box",
          }}
        />
      </span>
      <span style={{ display: "inline-flex", alignItems: "baseline", gap: "0.28em" }}>
        <span style={{ color: light ? "var(--eh-ink-primary, #141024)" : "var(--eh-ink-primary, #f5f2ff)" }}>
          {ar ? "إيجي هيلث" : "EgyHealth"}
        </span>
        <bdi dir="ltr" style={{ color: light ? "var(--eh-action-bg, #5b37c2)" : "var(--eh-ink-accent, #ffcca8)" }}>
          360
        </bdi>
      </span>
    </span>
  );
}

const HONORIFIC_PREFIX_RE =
  /^(?:(?:dr\.?|doctor|د\.?|دكتور|الدكتور|دكتورة|الدكتورة|طبيب|طبيبة)(?:\s+|$))+/iu;

function extractInitials(name: string): string {
  const words = name
    .normalize("NFC")
    .trim()
    .replace(HONORIFIC_PREFIX_RE, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  const letters = words.map((part) => Array.from(part)[0]?.toUpperCase() ?? "").join("");
  return letters || "EH";
}

export function FoundationPortrait({
  id,
  name,
  isDemoSurface,
  className,
}: {
  id: string;
  name: string;
  isDemoSurface: boolean;
  className?: string;
}) {
  const letters = extractInitials(name);
  return (
    <span
      className={className}
      aria-hidden="true"
      data-clean-room-avatar={isDemoSurface ? id : undefined}
    >
      {letters}
    </span>
  );
}

export function FoundationHeroVisual({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 420 280"
      role="img"
      aria-label={
        locale === "ar"
          ? "رسم توضيحي لمسار الرعاية المتصلة في EgyHealth 360"
          : "Connected care network architectural motif"
      }
      className={className}
    >
      <defs>
        <linearGradient id="ehHeroCard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#613dc8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#ffb88b" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id="ehPulseLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="55%" stopColor="#ffb88b" />
          <stop offset="100%" stopColor="#8ef0c7" />
        </linearGradient>
      </defs>
      <rect x="14" y="14" width="392" height="252" rx="28" fill="url(#ehHeroCard)" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
      <circle cx="318" cy="84" r="56" fill="#613dc8" fillOpacity="0.24" />
      <circle cx="318" cy="84" r="34" fill="#ffb88b" fillOpacity="0.2" />
      <circle cx="96" cy="204" r="46" fill="#613dc8" fillOpacity="0.18" />
      <path d="M56 150h72l20-44 26 76 22-46 18 14h150" fill="none" stroke="url(#ehPulseLine)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="44" y="42" width="164" height="58" rx="14" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.24" />
      <circle cx="68" cy="71" r="11" fill="#ffb88b" fillOpacity="0.9" />
      <rect x="90" y="61" width="92" height="8" rx="4" fill="currentColor" fillOpacity="0.65" />
      <rect x="90" y="76" width="62" height="6" rx="3" fill="currentColor" fillOpacity="0.35" />
      <rect x="218" y="182" width="160" height="54" rx="14" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.24" />
      <circle cx="242" cy="209" r="9" fill="#8ef0c7" fillOpacity="0.9" />
      <rect x="262" y="200" width="90" height="7" rx="3.5" fill="currentColor" fillOpacity="0.65" />
      <rect x="262" y="213" width="68" height="6" rx="3" fill="currentColor" fillOpacity="0.35" />
    </svg>
  );
}

export function FoundationPortalEmblem({
  role,
  className,
}: {
  role: "patient" | "doctor" | "pharmacy" | "laboratory" | "admin";
  className?: string;
}) {
  const accent =
    role === "patient"
      ? "#a78bfa"
      : role === "doctor"
        ? "#ffb88b"
        : role === "pharmacy"
          ? "#8ef0c7"
          : role === "laboratory"
            ? "#ffd188"
            : "#cbc3e6";

  return (
    <svg viewBox="0 0 72 72" aria-hidden="true" className={className}>
      <rect x="6" y="6" width="60" height="60" rx="18" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.52" strokeWidth="1.5" />
      {role === "patient" && (
        <path d="M36 49c-8-5.5-14-11-14-18.2A7.8 7.8 0 0 1 36 26a7.8 7.8 0 0 1 14 4.8C50 38 44 43.5 36 49Z" fill={accent} fillOpacity="0.34" stroke={accent} strokeWidth="2.2" />
      )}
      {role === "doctor" && (
        <>
          <path d="M24 21v9a10 10 0 0 0 20 0v-9" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M34 40v4a7 7 0 0 0 14 0v-2" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="48" cy="39" r="3.5" fill={accent} />
        </>
      )}
      {role === "pharmacy" && (
        <>
          <rect x="22" y="22" width="28" height="28" rx="6" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2.2" />
          <path d="M36 28v16M28 36h16" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {role === "laboratory" && (
        <path d="M30 22h12m-9 0v9l-9 15a2.2 2.2 0 0 0 1.9 3.3h20.2A2.2 2.2 0 0 0 48 46l-9-15v-9M28 41h16" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      )}
      {role === "admin" && (
        <>
          <path d="M36 19 22 25v10c0 8.5 5.6 15.6 14 18 8.4-2.4 14-9.5 14-18V25L36 19Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2.2" />
          <path d="m30 36 4.2 4.2 8.2-8.6" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
