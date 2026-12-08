export type Goal = 'fat_loss' | 'weight_gain' | 'strength' | 'bodybuilding' | 'transformation' | 'general'
export type Level = 'beginner' | 'intermediate' | 'advanced'

export interface PlanItem { ex: string; sets: number; reps: string; rest: number }
export interface PlanDay { name: string; focus: string; items: PlanItem[] }
export interface Programme {
  id: string
  name: string
  level: Level
  goals: Goal[]
  weeks: number
  perWeek: number
  blurb: string
  days: PlanDay[]
}

const i = (ex: string, sets: number, reps: string, rest = 90): PlanItem => ({ ex, sets, reps, rest })

export const PROGRAMMES: Programme[] = [
  {
    id: 'foundation-3', name: 'Foundation 3', level: 'beginner', goals: ['general', 'fat_loss', 'transformation'], weeks: 6, perWeek: 3,
    blurb: 'Three full-body sessions a week. Learn the big patterns, build the habit.',
    days: [
      { name: 'Day A', focus: 'Full body', items: [i('goblet-squat', 3, '10'), i('push-up', 3, '8–12'), i('lat-pulldown', 3, '10'), i('rdl', 3, '10'), i('plank', 3, '30 s', 60)] },
      { name: 'Day B', focus: 'Full body', items: [i('leg-press', 3, '12'), i('db-shoulder-press', 3, '10'), i('seated-row', 3, '12'), i('walking-lunge', 2, '10/leg'), i('dead-bug', 3, '8/side', 60)] },
      { name: 'Day C', focus: 'Conditioning', items: [i('surya-namaskar', 3, '4 rounds', 60), i('kb-swing', 4, '15'), i('mountain-climber', 4, '30 s', 45), i('farmer-carry', 3, '30 m'), i('side-plank', 2, '25 s/side', 45)] },
    ],
  },
  {
    id: 'shred-4', name: 'Shred 4', level: 'intermediate', goals: ['fat_loss', 'transformation'], weeks: 8, perWeek: 4,
    blurb: 'Upper/lower split with metabolic finishers. Keep protein high, steps higher.',
    days: [
      { name: 'Upper', focus: 'Push + pull', items: [i('incline-db-press', 4, '8–10'), i('barbell-row', 4, '8–10'), i('db-shoulder-press', 3, '10'), i('lat-pulldown', 3, '12'), i('burpee', 3, '12', 45)] },
      { name: 'Lower', focus: 'Squat + hinge', items: [i('back-squat', 4, '6–8', 150), i('rdl', 3, '10'), i('bulgarian-split-squat', 3, '10/leg'), i('calf-raise', 3, '15', 60), i('skipping', 5, '60 s', 30)] },
      { name: 'Upper B', focus: 'Volume', items: [i('bench-press', 4, '8'), i('seated-row', 4, '12'), i('lateral-raise', 3, '15', 60), i('triceps-pushdown', 3, '12', 60), i('hammer-curl', 3, '12', 60)] },
      { name: 'Lower B', focus: 'Glutes + engine', items: [i('hip-thrust', 4, '10'), i('leg-press', 3, '15'), i('walking-lunge', 3, '12/leg'), i('kb-swing', 4, '20', 60), i('rowing-erg', 1, '10 min', 0)] },
    ],
  },
  {
    id: 'mass-5', name: 'Mass Builder 5', level: 'intermediate', goals: ['weight_gain', 'bodybuilding'], weeks: 10, perWeek: 5,
    blurb: 'Push / pull / legs / upper / lower. Eat in a 300–400 kcal surplus.',
    days: [
      { name: 'Push', focus: 'Chest · shoulders · triceps', items: [i('bench-press', 4, '6–8', 150), i('incline-db-press', 3, '10'), i('ohp', 3, '8'), i('lateral-raise', 4, '15', 60), i('skull-crusher', 3, '10')] },
      { name: 'Pull', focus: 'Back · biceps', items: [i('deadlift', 3, '5', 180), i('pull-up', 4, 'AMRAP'), i('barbell-row', 3, '8'), i('face-pull', 3, '15', 60), i('barbell-curl', 3, '10', 60)] },
      { name: 'Legs', focus: 'Quads · hams · calves', items: [i('back-squat', 4, '6–8', 180), i('rdl', 3, '8'), i('leg-press', 3, '12'), i('calf-raise', 4, '12', 60), i('hanging-knee-raise', 3, '12', 60)] },
      { name: 'Upper', focus: 'Hypertrophy', items: [i('incline-db-press', 4, '10'), i('db-row', 4, '10/arm'), i('cable-fly', 3, '12', 60), i('rear-delt-fly', 3, '15', 60), i('hammer-curl', 3, '12', 60)] },
      { name: 'Lower', focus: 'Hypertrophy', items: [i('hip-thrust', 4, '10'), i('bulgarian-split-squat', 3, '10/leg'), i('leg-press', 3, '15'), i('calf-raise', 3, '20', 45), i('plank', 3, '45 s', 45)] },
    ],
  },
  {
    id: 'strength-531', name: 'Barbell Strength', level: 'advanced', goals: ['strength'], weeks: 12, perWeek: 4,
    blurb: 'Wave-loaded main lifts with targeted accessories. Track every top set.',
    days: [
      { name: 'Squat day', focus: 'Back squat', items: [i('back-squat', 5, '5/3/1', 210), i('rdl', 3, '8', 120), i('walking-lunge', 3, '10/leg'), i('hanging-knee-raise', 3, '12', 60)] },
      { name: 'Bench day', focus: 'Bench press', items: [i('bench-press', 5, '5/3/1', 210), i('chest-dip', 4, '8–10'), i('db-row', 4, '10/arm'), i('triceps-pushdown', 3, '15', 60)] },
      { name: 'Deadlift day', focus: 'Deadlift', items: [i('deadlift', 5, '5/3/1', 240), i('hip-thrust', 3, '8'), i('pull-up', 4, '6–8'), i('farmer-carry', 3, '40 m')] },
      { name: 'Press day', focus: 'Overhead press', items: [i('ohp', 5, '5/3/1', 180), i('incline-db-press', 3, '10'), i('face-pull', 4, '15', 60), i('barbell-curl', 3, '10', 60)] },
    ],
  },
  {
    id: 'home-hiit', name: 'Home HIIT 20', level: 'beginner', goals: ['fat_loss', 'general'], weeks: 4, perWeek: 4,
    blurb: 'No equipment, 20 minutes. Works on a hostel floor or a terrace.',
    days: [
      { name: 'Circuit 1', focus: 'Legs + engine', items: [i('bw-squat', 4, '40 s', 20), i('mountain-climber', 4, '30 s', 30), i('walking-lunge', 3, '12/leg', 30), i('plank', 3, '40 s', 20)] },
      { name: 'Circuit 2', focus: 'Upper + core', items: [i('push-up', 4, '10', 30), i('burpee', 4, '10', 30), i('diamond-push-up', 3, '8', 30), i('dead-bug', 3, '10/side', 20)] },
    ],
  },
  {
    id: 'recomp-advanced', name: 'Recomp Pro', level: 'advanced', goals: ['transformation', 'bodybuilding', 'fat_loss'], weeks: 12, perWeek: 5,
    blurb: 'High-frequency training at maintenance calories. For lifters with 2+ years behind them.',
    days: [
      { name: 'Chest + back', focus: 'Antagonist supersets', items: [i('bench-press', 4, '8', 120), i('barbell-row', 4, '8', 120), i('cable-fly', 3, '12', 60), i('pull-up', 3, 'AMRAP')] },
      { name: 'Legs', focus: 'Strength-hypertrophy', items: [i('back-squat', 5, '5', 180), i('rdl', 4, '8'), i('bulgarian-split-squat', 3, '10/leg'), i('calf-raise', 4, '15', 45)] },
      { name: 'Shoulders + arms', focus: 'Pump', items: [i('ohp', 4, '6'), i('lateral-raise', 4, '15', 45), i('skull-crusher', 3, '10', 60), i('barbell-curl', 3, '10', 60)] },
      { name: 'Conditioning', focus: 'Engine', items: [i('thruster', 5, '10', 60), i('kb-swing', 5, '20', 45), i('rowing-erg', 1, '15 min', 0)] },
      { name: 'Posterior', focus: 'Hinge + pull', items: [i('deadlift', 4, '4', 210), i('hip-thrust', 4, '10'), i('seated-row', 3, '12'), i('face-pull', 3, '15', 45)] },
    ],
  },
]

export const PROG_BY_ID = Object.fromEntries(PROGRAMMES.map((p) => [p.id, p])) as Record<string, Programme>
