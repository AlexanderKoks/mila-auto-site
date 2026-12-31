import { env } from './env'

/**
 * Transport shared by the site's own messages (lib/email.ts) and the admin's (lib/payload-email.ts).
 * No 'server-only' here: payload.config loads it in the CLI too (migrate, seed).
 */
export type OutgoingMail = { to: string[]; subject: string; text?: string; html?: string }

export const emailReady = env.EMAIL_PROVIDER === 'resend' && Boolean(env.RESEND_API_KEY)

/** Never throws: a failed email must not lose a customer's request or reveal which staff accounts exist. */
export async function sendWithResend(mail: OutgoingMail): Promise<boolean> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, ...mail }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.error('[email] resend failed', res.status, await res.text())
    return res.ok
  } catch (e) {
    console.error('[email] resend unreachable', (e as Error).message)
    return false
  }
}
