import 'server-only'
import { headers } from 'next/headers'
import { env } from './env'

/**
 * Best-effort in-memory rate limit per IP. On serverless each instance has its own memory,
 * so this only slows down simple abuse; Turnstile is the real protection.
 * Production upgrade path: a shared store (Postgres table or Upstash) behind the same function.
 */
const hits = new Map<string, number[]>()
export async function rateLimit(key: string, max = 5, windowMs = 10 * 60 * 1000): Promise<boolean> {
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
  const id = `${key}:${ip}`
  const now = Date.now()
  const list = (hits.get(id) ?? []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(id, list)
  if (hits.size > 5000) hits.clear()
  return list.length <= max
}

/** Both keys are needed: with the secret alone the form has no widget and every request would be refused. */
export const turnstileSiteKey = env.TURNSTILE_SECRET_KEY && env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined

/** Cloudflare Turnstile check. Disabled (returns true) until both keys are configured. */
export async function verifyTurnstile(token: string | null | undefined): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY || !turnstileSiteKey) return true
  if (!token) return false
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(10_000),
    })
    const data = (await res.json()) as { success?: boolean }
    return Boolean(data.success)
  } catch (e) {
    console.error('[turnstile] check failed', (e as Error).message)
    return false
  }
}
