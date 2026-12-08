import type { Gender } from './types'

export const iso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export const today = () => iso(new Date())
export const addDays = (d: Date | string, n: number) => {
  const x = typeof d === 'string' ? new Date(d + 'T00:00:00') : new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000)

/** Monday = 0 */
export const weekdayIdx = (d = new Date()) => (d.getDay() + 6) % 7

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}`

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
export const rupees = (n: number) => `₹${inr.format(Math.round(n))}`
export const compactINR = (n: number) => {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`
  if (n >= 1e3) return `₹${(n / 1e3).toFixed(1)}k`
  return rupees(n)
}
export const fmtNum = (n: number) => inr.format(n)

export const fmtDate = (s: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString('en-IN', opts)

export const initials = (name: string) => name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

export const bmi = (kg: number, cm: number) => kg / Math.pow(cm / 100, 2)
export const bmiBand = (b: number) => (b < 18.5 ? 'Underweight' : b < 23 ? 'Normal' : b < 25 ? 'Overweight' : 'Obese')

/** US Navy method, measurements in cm. Returns body-fat %. */
export function navyBodyFat(gender: Gender, heightCm: number, waistCm: number, neckCm: number, hipCm?: number) {
  const log = Math.log10
  if (gender === 'female') {
    if (!hipCm) return NaN
    return 495 / (1.29579 - 0.35004 * log(waistCm + hipCm - neckCm) + 0.221 * log(heightCm)) - 450
  }
  return 495 / (1.0324 - 0.19077 * log(waistCm - neckCm) + 0.15456 * log(heightCm)) - 450
}

export function bmr(gender: Gender, kg: number, cm: number, age: number) {
  return 10 * kg + 6.25 * cm - 5 * age + (gender === 'female' ? -161 : 5)
}

export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

export function downloadText(filename: string, text: string, type = 'text/plain') {
  const blob = new Blob([text], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function toCSV(rows: Record<string, unknown>[]) {
  if (!rows.length) return ''
  const cols = Object.keys(rows[0])
  const esc = (v: unknown) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
}

export async function compressImage(file: File, max = 720): Promise<string> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url })
  const scale = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * scale)
  c.height = Math.round(img.height * scale)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  URL.revokeObjectURL(url)
  return c.toDataURL('image/jpeg', 0.78)
}
