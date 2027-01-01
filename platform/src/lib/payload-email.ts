import type { EmailAdapter, SendEmailOptions } from 'payload'
import { env } from './env'
import { emailReady, sendWithResend } from './resend'

/** "Mila Auto <no-reply@site.com>" -> name and address. */
export const parseFrom = (from: string) => {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from)
  return m ? { name: m[1].replace(/^"|"$/g, ''), address: m[2] } : { name: 'Mila Auto', address: from.trim() }
}

type To = SendEmailOptions['to']
export const recipients = (to: To): string[] =>
  (Array.isArray(to) ? to : [to]).flatMap((t) => (!t ? [] : typeof t === 'string' ? [t] : [t.address]))

const from = parseFrom(env.EMAIL_FROM)

/** Email of the admin itself: the "Forgot password" link. Same provider and sender as the site's messages. */
export const payloadEmail: EmailAdapter<boolean> = ({ payload }) => ({
  name: 'mila-email',
  defaultFromAddress: from.address,
  defaultFromName: from.name,
  sendEmail: async (message) => {
    const to = recipients(message.to)
    if (emailReady) {
      return sendWithResend({
        to,
        subject: message.subject ?? '',
        html: message.html ? String(message.html) : undefined,
        text: message.text ? String(message.text) : undefined,
      })
    }
    // The body holds a password reset link: never log it
    payload.logger.info(`[email:console] to=${to.join(', ')} subject="${message.subject ?? ''}" (not sent: EMAIL_PROVIDER is console)`)
    return false
  },
})
