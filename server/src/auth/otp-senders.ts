import { Logger } from '@nestjs/common'

/**
 * Pluggable OTP delivery. Pick with env:
 *   SMS_PROVIDER   = console (default) | msg91 | twilio
 *   EMAIL_PROVIDER = console (default) | resend | brevo
 * Every provider is optional; with none configured, codes are logged (and echoed in dev when OTP_DEV_ECHO=true).
 */
export interface OtpSender {
  readonly id: string
  send(to: string, code: string, ttlMin: number): Promise<void>
}

const log = new Logger('OTP')
const env = (k: string) => process.env[k]?.trim() || undefined
const mask = (to: string) => (to.includes('@') ? to.replace(/^(.).*(@.*)$/, '$1***$2') : `${to.slice(0, 5)}*****${to.slice(-2)}`)

async function post(url: string, init: RequestInit, label: string) {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`${label} ${res.status}: ${(await res.text()).slice(0, 200)}`)
}

export class ConsoleSender implements OtpSender {
  readonly id = 'console'
  async send(to: string, code: string) {
    log.log(`OTP for ${mask(to)}: ${process.env.NODE_ENV === 'production' ? '******' : code}`)
  }
}

/** MSG91 OTP via Flow API v5 — needs a DLT-approved template with an ##otp## variable. */
export class Msg91Sender implements OtpSender {
  readonly id = 'msg91'
  async send(to: string, code: string) {
    await post('https://control.msg91.com/api/v5/flow', {
      method: 'POST',
      headers: { authkey: env('MSG91_AUTH_KEY') ?? '', 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ template_id: env('MSG91_TEMPLATE_ID'), short_url: '0', recipients: [{ mobiles: to.replace(/^\+/, ''), otp: code }] }),
    }, 'MSG91')
  }
}

/** Twilio Programmable Messaging (or a Messaging Service SID). */
export class TwilioSender implements OtpSender {
  readonly id = 'twilio'
  async send(to: string, code: string, ttlMin: number) {
    const sid = env('TWILIO_ACCOUNT_SID') ?? ''
    const form = new URLSearchParams({ To: to, Body: `${code} is your FitCognix login code. Valid for ${ttlMin} minutes. Do not share it.` })
    if (env('TWILIO_MESSAGING_SERVICE_SID')) form.set('MessagingServiceSid', env('TWILIO_MESSAGING_SERVICE_SID')!)
    else form.set('From', env('TWILIO_FROM') ?? '')
    await post(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${env('TWILIO_AUTH_TOKEN') ?? ''}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    }, 'Twilio')
  }
}

const emailText = (code: string, ttlMin: number) => ({
  subject: `${code} is your FitCognix login code`,
  text: `Your FitCognix login code is ${code}. It is valid for ${ttlMin} minutes.\n\nIf you did not ask for this, you can ignore this email.`,
})

/** Resend (free tier: 3,000 emails/month). */
export class ResendSender implements OtpSender {
  readonly id = 'resend'
  async send(to: string, code: string, ttlMin: number) {
    await post('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY') ?? ''}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env('EMAIL_FROM') ?? 'FitCognix <onboarding@resend.dev>', to: [to], ...emailText(code, ttlMin) }),
    }, 'Resend')
  }
}

/** Brevo transactional email (free tier: 300 emails/day). */
export class BrevoSender implements OtpSender {
  readonly id = 'brevo'
  async send(to: string, code: string, ttlMin: number) {
    const from = env('EMAIL_FROM') ?? 'FitCognix <no-reply@fitcognix.in>'
    const m = from.match(/^(.*)<(.+)>$/)
    const t = emailText(code, ttlMin)
    await post('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env('BREVO_API_KEY') ?? '', 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { name: m?.[1].trim() || 'FitCognix', email: m?.[2] ?? from }, to: [{ email: to }], subject: t.subject, textContent: t.text }),
    }, 'Brevo')
  }
}

export function smsSender(): OtpSender {
  switch ((env('SMS_PROVIDER') ?? 'console').toLowerCase()) {
    case 'msg91': return new Msg91Sender()
    case 'twilio': return new TwilioSender()
    default: return new ConsoleSender()
  }
}

export function emailSender(): OtpSender {
  switch ((env('EMAIL_PROVIDER') ?? 'console').toLowerCase()) {
    case 'resend': return new ResendSender()
    case 'brevo': return new BrevoSender()
    default: return new ConsoleSender()
  }
}
