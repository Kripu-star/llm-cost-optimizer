import type { ReactElement } from "react";
import { SITE_NAME } from "@/lib/site";

/** Open Graph / X card size (both use 1200×630). */
export const OG_SIZE = { width: 1200, height: 630 };

/**
 * The share-card layout, rendered to PNG by next/og (Satori). Satori supports
 * only inline styles and flexbox, and every element with several children
 * needs display: flex.
 */
export function OgCard(props: { eyebrow: string; headline: string; detail: string }): ReactElement {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#18181b", color: "#fafafa", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", fontSize: 32, color: "#a1a1aa" }}>{props.eyebrow}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 700, lineHeight: 1.05, color: "#34d399" }}>{props.headline}</div>
        <div style={{ display: "flex", fontSize: 36, color: "#e4e4e7" }}>{props.detail}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#a1a1aa" }}>
        <div style={{ display: "flex" }}>{SITE_NAME}</div>
        <div style={{ display: "flex" }}>Check your own LLM bill, free</div>
      </div>
    </div>
  );
}
