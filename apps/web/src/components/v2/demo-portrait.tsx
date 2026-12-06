import { useApp } from "../context";
import expressive from "./patient-discovery-signature.module.css";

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
  const letters = words.map((word) => Array.from(word)[0]?.toUpperCase() ?? "").join("");
  return letters || "EH";
}

/** Accessible clean-room initials avatar for synthetic provider cards and profiles. */
export function ProviderPortrait({ providerId, name, discovery = false }: { providerId: string; name: string; discovery?: boolean }) {
  const { api, session } = useApp();
  const isDemo = api.mode === "demo" && session.mode === "demo";
  const initials = extractInitials(name);
  if (discovery && isDemo) {
    return (
      <figure className={expressive.portrait} aria-hidden="true" data-discovery-portrait>
        <span className={expressive.initials} data-discovery-initials>{initials}</span>
      </figure>
    );
  }
  return (
    <span
      className="avatar large"
      aria-hidden="true"
      data-clean-room-avatar={isDemo ? providerId : undefined}
    >
      {initials}
    </span>
  );
}
