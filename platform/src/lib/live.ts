import { env } from './env'

/**
 * Text in [brackets] is a note for the owner: a figure or term nobody has confirmed yet.
 * The pilot shows it, so it is easy to see what is missing. The live site (SITE_STAGE=production) never does.
 */
export const isLive = env.SITE_STAGE === 'production'

const NOTE = /\[[^\]]*\]/

export const hasNote = (v: string | null | undefined): boolean => NOTE.test(v ?? '')

/** A value for a label or a figure: null when it is empty, or still unconfirmed on the live site. */
export const confirmed = (v: string | null | undefined, live = isLive): string | null => (!v || (live && hasNote(v)) ? null : v)

/** A sentence with a note at the end: the live site keeps the sentence and drops the note. */
export const withoutNotes = (v: string, live = isLive): string =>
  live ? v.replace(/\s*\[[^\]]*\]/g, '').trim() : v
