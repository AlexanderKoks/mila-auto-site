'use client'

import { useEffect, useRef } from 'react'

type Api = {
  render: (el: HTMLElement, o: { sitekey: string; language?: string; theme?: 'light' | 'dark' | 'auto' }) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: Api
  }
}

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loading: Promise<void> | null = null

const load = () =>
  (loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SRC
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      loading = null // the next form on the page may try again
      reject(new Error('Turnstile did not load'))
    }
    document.head.appendChild(s)
  }))

/**
 * Cloudflare bot check. Adds the hidden "cf-turnstile-response" field to the form around it.
 * A token works once, so a new `attempt` (the last form result) draws a fresh check.
 */
export function Turnstile({ siteKey, locale, attempt }: { siteKey: string; locale: string; attempt?: unknown }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let id: string | undefined
    let gone = false
    load()
      .then(() => {
        if (gone || !box.current || !window.turnstile) return
        id = window.turnstile.render(box.current, { sitekey: siteKey, language: locale, theme: 'auto' })
      })
      .catch(() => undefined) // blocked by an extension: the server answers with "call us"
    return () => {
      gone = true
      if (id) window.turnstile?.remove(id)
    }
  }, [siteKey, locale, attempt])
  return <div ref={box} />
}
