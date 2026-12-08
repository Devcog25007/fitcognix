/** Shared helpers: dates are calendar days in Asia/Kolkata, stored as UTC midnight for @db.Date columns. */
export const DAY = 86_400_000

export const istToday = (now = new Date()) => new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10)
export const dateOnly = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00.000Z`)
export const isoDay = (d: Date) => d.toISOString().slice(0, 10)

export function ageOn(dob: Date, on = new Date()) {
  let age = on.getUTCFullYear() - dob.getUTCFullYear()
  const m = on.getUTCMonth() - dob.getUTCMonth()
  if (m < 0 || (m === 0 && on.getUTCDate() < dob.getUTCDate())) age--
  return age
}
export const isMinor = (dob?: Date | null) => !!dob && ageOn(dob) < 18

/** Same formula as the web onboarding: Mifflin-St Jeor × 1.45, goal adjustment, floor 1,300 kcal women / 1,600 men. */
export function targets(gender: string, kg: number, cm: number, age: number, goal: string) {
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (gender === 'female' ? -161 : 5)
  const tdee = bmr * 1.45
  const adj = goal === 'FAT_LOSS' ? -450 : goal === 'TRANSFORMATION' ? -250 : goal === 'WEIGHT_GAIN' || goal === 'BODYBUILDING' ? 350 : 0
  const floor = gender === 'female' ? 1300 : 1600
  const kcal = Math.max(floor, Math.round((tdee + adj) / 50) * 50)
  const protein = Math.round(kg * (goal === 'GENERAL' ? 1.4 : 1.8))
  return { targetKcal: kcal, targetProtein: protein }
}

export const bmi = (kg: number, cm: number) => Math.round((kg / Math.pow(cm / 100, 2)) * 10) / 10
/** Asian BMI cut-offs (WHO expert consultation). */
export const bmiBand = (b: number) => (b < 18.5 ? 'Underweight' : b < 23 ? 'Normal' : b < 25 ? 'Overweight' : 'Obese')

/** US Navy body-fat estimate, centimetres. */
export function navyBodyFat(gender: string, heightCm: number, waist: number, neck: number, hip?: number | null) {
  if (gender === 'female') {
    if (!hip || waist + hip - neck <= 0) return null
    return 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(heightCm)) - 450
  }
  if (waist - neck <= 0) return null
  return 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(heightCm)) - 450
}

/** Epley estimated one-rep max. */
export const e1rm = (kg: number, reps: number) => (reps <= 0 || kg <= 0 ? 0 : reps === 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10)

export const csvEscape = (v: unknown) => {
  const s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const toCsv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return ''
  const cols = Object.keys(rows[0])
  return [cols.join(','), ...rows.map((r) => cols.map((c) => csvEscape(r[c])).join(','))].join('\n') + '\n'
}

/** Default programme for a goal and level, mirroring the web onboarding. */
export const PROGRAMME_FOR: Record<string, Record<string, string>> = {
  FAT_LOSS: { beginner: 'foundation-3', intermediate: 'shred-4', advanced: 'recomp-advanced' },
  WEIGHT_GAIN: { beginner: 'foundation-3', intermediate: 'mass-5', advanced: 'mass-5' },
  STRENGTH: { beginner: 'foundation-3', intermediate: 'strength-531', advanced: 'strength-531' },
  BODYBUILDING: { beginner: 'foundation-3', intermediate: 'mass-5', advanced: 'recomp-advanced' },
  TRANSFORMATION: { beginner: 'foundation-3', intermediate: 'shred-4', advanced: 'recomp-advanced' },
  GENERAL: { beginner: 'home-hiit', intermediate: 'foundation-3', advanced: 'shred-4' },
}
