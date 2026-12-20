import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard } from "@/lib/og/card";

export const alt = "LLM Cost Optimizer: see what your LLM API bill could cost instead";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Default share card for the home page (built once at build time). */
export default function Image() {
  return new ImageResponse(
    <OgCard eyebrow="Free LLM cost check" headline="Is your LLM bill too high?" detail="Cheaper models, caching and batch pricing, worked out for your workload." />,
    size,
  );
}
