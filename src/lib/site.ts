/**
 * Public base URL, used for absolute links in emails and social previews.
 * Set NEXT_PUBLIC_SITE_URL per environment; the fallback is the production
 * deploy, so previews never point at localhost if the variable is missing.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://llm-cost-optimizer-jade.vercel.app").replace(/\/$/, "");

export const SITE_NAME = "LLM Cost Optimizer";
