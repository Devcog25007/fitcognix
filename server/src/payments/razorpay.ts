import { createHmac, timingSafeEqual } from 'crypto'

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export const razorpayConfigured = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string, secret: string) {
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  return safeEqual(expected, signature)
}

/** Webhook signature: HMAC_SHA256(raw request body, webhook_secret), sent in X-Razorpay-Signature */
export function verifyWebhookSignature(rawBody: Buffer, signature: string, secret: string) {
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex')
  return safeEqual(expected, signature)
}

const auth = () => 'Basic ' + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')

/** Creates a Razorpay order; without keys returns a local test order (stub) so the flow works end to end in development. */
export async function createOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  if (!razorpayConfigured()) {
    return { id: `order_test_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, amount: amountPaise, currency: 'INR', receipt, status: 'created', stub: true as const }
  }
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth() },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: receipt.slice(0, 40), notes }),
  })
  if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`)
  return (await res.json()) as { id: string; amount: number; currency: string; receipt: string; status: string; stub?: undefined }
}

export async function refundPayment(paymentId: string, amountPaise?: number) {
  if (!razorpayConfigured()) return { id: `rfnd_test_${Date.now().toString(36)}`, stub: true }
  const res = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth() },
    body: JSON.stringify(amountPaise ? { amount: amountPaise } : {}),
  })
  if (!res.ok) throw new Error(`Razorpay refund failed: ${res.status} ${await res.text()}`)
  return (await res.json()) as { id: string }
}

/** Prices are GST-inclusive. Intra-state (Karnataka → Karnataka): CGST 9% + SGST 9%; inter-state: IGST 18%. */
export function gstSplit(amountPaise: number, interState = false) {
  const taxable = Math.round(amountPaise / 1.18)
  const tax = amountPaise - taxable
  return interState
    ? { taxablePaise: taxable, cgstPaise: 0, sgstPaise: 0, igstPaise: tax }
    : { taxablePaise: taxable, cgstPaise: Math.floor(tax / 2), sgstPaise: tax - Math.floor(tax / 2), igstPaise: 0 }
}

/** Indian financial year label for a date, e.g. 2026-12-08 → "26-27". */
export const fyLabel = (d: Date) => {
  const ist = new Date(d.getTime() + 5.5 * 3600_000)
  const y = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1
  return `${String(y).slice(2)}-${String(y + 1).slice(2)}`
}

/** Applies a coupon to a price. Returns the discount in paise (never more than the price). */
export function couponDiscount(pricePaise: number, c: { kind: 'PERCENT' | 'FLAT'; value: number }) {
  const d = c.kind === 'PERCENT' ? Math.round((pricePaise * Math.min(100, c.value)) / 100) : c.value
  return Math.max(0, Math.min(pricePaise, d))
}
