/**
 * Minimal Resend client: one POST to their REST API, no SDK dependency.
 * Docs: https://resend.com/docs/api-reference/emails/send-email
 */
export interface EmailMessage {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Resend drops a repeat send with the same key within 24 h, so a retried request never emails twice. */
  idempotencyKey: string;
}

export type SendResult = { ok: true; id: string } | { ok: false; reason: "timeout" | "network" | "rejected"; status?: number };

export async function sendEmail(
  apiKey: string,
  message: EmailMessage,
  options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<SendResult> {
  const { timeoutMs = 10_000, fetchImpl = fetch } = options;
  let res: Response;
  try {
    res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": message.idempotencyKey,
      },
      body: JSON.stringify({
        from: message.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const name = (err as { name?: string })?.name;
    return { ok: false, reason: name === "TimeoutError" || name === "AbortError" ? "timeout" : "network" };
  }
  if (!res.ok) return { ok: false, reason: "rejected", status: res.status };
  const body = (await res.json().catch(() => null)) as { id?: unknown } | null;
  return typeof body?.id === "string" ? { ok: true, id: body.id } : { ok: false, reason: "rejected", status: res.status };
}
