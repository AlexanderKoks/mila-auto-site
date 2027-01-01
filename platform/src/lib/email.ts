import 'server-only'
import { emailReady, sendWithResend } from './resend'

type Mail = { to: string; subject: string; text: string }

/**
 * One entry point for the site's outgoing email. Swap the provider with EMAIL_PROVIDER;
 * callers never know which service sends it.
 * Pilot default is "console": without an own domain we cannot send to customers reliably.
 */
export async function sendEmail(mail: Mail): Promise<void> {
  if (emailReady) {
    await sendWithResend({ ...mail, to: [mail.to] })
    return
  }
  // Neither the address nor the text: logs are kept longer and read by more people than mail
  console.info(`[email:console] not sent, EMAIL_PROVIDER is console: ${mail.subject}`)
}
