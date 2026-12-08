import { createHmac, timingSafeEqual } from 'crypto'

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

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

export async function createOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  const id = process.env.RAZORPAY_KEY_ID
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!id || !secret) {
    return { id: `order_test_${Date.now().toString(36)}`, amount: amountPaise, currency: 'INR', receipt, status: 'created', stub: true }
  }
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes }),
  })
  if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`)
  return (await res.json()) as { id: string; amount: number; currency: string; receipt: string; status: string }
}

/** Intra-state (Karnataka → Karnataka) supply: CGST 9% + SGST 9%; inter-state would be IGST 18%. Prices are GST-inclusive. */
export function gstSplit(amountPaise: number, interState = false) {
  const taxable = Math.round(amountPaise / 1.18)
  const tax = amountPaise - taxable
  return interState
    ? { taxablePaise: taxable, cgstPaise: 0, sgstPaise: 0, igstPaise: tax }
    : { taxablePaise: taxable, cgstPaise: Math.floor(tax / 2), sgstPaise: tax - Math.floor(tax / 2), igstPaise: 0 }
}
