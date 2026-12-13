"use client";
import styles from "./brand-logo.module.css";

/** Clean-room original EgyHealth 360 brand mark; theme is presentation, never session state. */
export function BrandLogo({ decorative = false, language = "en" }: { decorative?: boolean; language?: "en" | "ar" }) {
  const ar = language === "ar";
  return (
    <span
      className={styles.logo}
      data-clean-room-brand="true"
      dir={ar ? "rtl" : "ltr"}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "EgyHealth 360"}
      aria-hidden={decorative || undefined}
    >
      <span className={styles.mark} aria-hidden="true">
        <span className={styles.markPulse} />
        <span className={styles.markNode} />
      </span>
      <span className={styles.wordmark}>
        <span className={styles.brandName}>{ar ? "إيجي هيلث" : "EgyHealth"}</span>
        <bdi dir="ltr" className={styles.brandNum}>360</bdi>
      </span>
    </span>
  );
}
