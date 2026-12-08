import { FOOD_BY_ID } from '../data/foods'
import { PROG_BY_ID, type PlanDay } from '../data/programmes'
import type { ClassSession, MealLog, State, WorkoutLog } from './types'
import { addDays, iso, weekdayIdx } from './util'

const SCHEDULE: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] }

export function planDayFor(programmeId: string, date = new Date()): PlanDay | null {
  const prog = PROG_BY_ID[programmeId]
  if (!prog) return null
  const slots = SCHEDULE[prog.perWeek] ?? SCHEDULE[4]
  const idx = slots.indexOf(weekdayIdx(date))
  return idx === -1 ? null : prog.days[idx % prog.days.length]
}

export function totals(meals: MealLog[]) {
  return meals.reduce(
    (a, m) => {
      const f = FOOD_BY_ID[m.foodId]
      if (!f) return a
      return { kcal: a.kcal + f.kcal * m.qty, p: a.p + f.p * m.qty, c: a.c + f.c * m.qty, f: a.f + f.f * m.qty }
    },
    { kcal: 0, p: 0, c: 0, f: 0 },
  )
}

export function streak(s: State) {
  const active = new Set([...s.checkins, ...s.workouts.map((w) => w.date)])
  let n = 0
  let d = new Date()
  if (!active.has(iso(d))) d = addDays(d, -1)
  while (active.has(iso(d))) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function nextBookedClass(classes: ClassSession[], me = 'me') {
  const now = new Date()
  const wd = weekdayIdx(now)
  const hhmm = now.toTimeString().slice(0, 5)
  const mine = classes.filter((c) => c.booked.includes(me))
  const score = (c: ClassSession) => {
    let delta = (c.weekday - wd + 7) % 7
    if (delta === 0 && c.time < hhmm) delta = 7
    return delta * 1440 + parseInt(c.time) * 60 + parseInt(c.time.slice(3))
  }
  const sorted = mine.sort((a, b) => score(a) - score(b))
  const c = sorted[0]
  if (!c) return null
  const delta = (c.weekday - wd + 7) % 7 || (c.time < hhmm ? 7 : 0)
  return { cls: c, date: iso(addDays(now, delta)) }
}

export function bestLifts(workouts: WorkoutLog[]) {
  const best: Record<string, { kg: number; reps: number; date: string; e1rm: number }> = {}
  for (const w of workouts) {
    for (const e of w.entries) {
      for (const st of e.sets) {
        if (!st.kg) continue
        const e1rm = st.kg * (1 + st.reps / 30)
        if (!best[e.ex] || e1rm > best[e.ex].e1rm) best[e.ex] = { kg: st.kg, reps: st.reps, date: w.date, e1rm }
      }
    }
  }
  return best
}
