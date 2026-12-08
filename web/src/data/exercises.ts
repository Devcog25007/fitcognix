export type Muscle = 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core' | 'Full body' | 'Cardio'
export type Equipment = 'Barbell' | 'Dumbbell' | 'Machine' | 'Cable' | 'Bodyweight' | 'Kettlebell' | 'Band'

export interface Exercise {
  id: string
  name: string
  muscle: Muscle
  equipment: Equipment
  level: 1 | 2 | 3
  cues: string[]
  mistake: string
}

type Row = [string, string, Muscle, Equipment, 1 | 2 | 3, string[], string]

const rows: Row[] = [
  ['bench-press', 'Barbell bench press', 'Chest', 'Barbell', 2, ['Shoulder blades pinched and down', 'Bar to lower chest, elbows ~45°', 'Drive feet into the floor'], 'Bouncing the bar off the chest'],
  ['incline-db-press', 'Incline dumbbell press', 'Chest', 'Dumbbell', 2, ['Bench at 30°', 'Lower to upper chest with control', 'Press up and slightly in'], 'Flaring elbows to 90°'],
  ['push-up', 'Push-up', 'Chest', 'Bodyweight', 1, ['Hands under shoulders', 'Body in one straight line', 'Chest touches a fist-height target'], 'Hips sagging'],
  ['cable-fly', 'Cable fly', 'Chest', 'Cable', 2, ['Soft bend in elbows', 'Hug a big tree', 'Squeeze 1 second at the middle'], 'Turning it into a press'],
  ['chest-dip', 'Parallel bar dip', 'Chest', 'Bodyweight', 3, ['Lean torso slightly forward', 'Lower till shoulders are level with elbows', 'Lock out without shrugging'], 'Going too deep with shoulder pain'],

  ['deadlift', 'Conventional deadlift', 'Back', 'Barbell', 3, ['Bar over mid-foot', 'Lats tight, chest up', 'Push the floor away, hips and shoulders rise together'], 'Rounding the lower back'],
  ['pull-up', 'Pull-up', 'Back', 'Bodyweight', 3, ['Start from a dead hang', 'Pull elbows to ribs', 'Chin over bar, no kipping'], 'Half reps'],
  ['lat-pulldown', 'Lat pulldown', 'Back', 'Machine', 1, ['Thighs locked under pad', 'Pull bar to upper chest', 'Control the return'], 'Leaning far back and yanking'],
  ['barbell-row', 'Bent-over barbell row', 'Back', 'Barbell', 2, ['Hinge to ~45°', 'Pull to belly button', 'Keep the spine neutral'], 'Standing up as you row'],
  ['seated-row', 'Seated cable row', 'Back', 'Cable', 1, ['Sit tall', 'Pull handle to lower ribs', 'Squeeze shoulder blades'], 'Rocking the torso'],
  ['db-row', 'Single-arm dumbbell row', 'Back', 'Dumbbell', 1, ['Hand and knee on bench', 'Row towards the hip', 'Pause at the top'], 'Twisting the torso open'],

  ['back-squat', 'Barbell back squat', 'Legs', 'Barbell', 2, ['Brace before you descend', 'Knees track over toes', 'Hips just below knees'], 'Heels lifting off the floor'],
  ['goblet-squat', 'Goblet squat', 'Legs', 'Dumbbell', 1, ['Hold weight at chest', 'Sit between the heels', 'Elbows inside knees at the bottom'], 'Chest collapsing forward'],
  ['bw-squat', 'Bodyweight squat', 'Legs', 'Bodyweight', 1, ['Feet shoulder-width', 'Arms forward for balance', 'Stand tall, squeeze glutes'], 'Knees caving in'],
  ['rdl', 'Romanian deadlift', 'Legs', 'Barbell', 2, ['Soft knees', 'Push hips back, bar close to legs', 'Stop when hamstrings are stretched'], 'Squatting it down'],
  ['walking-lunge', 'Walking lunge', 'Legs', 'Dumbbell', 1, ['Long stride', 'Back knee kisses the floor', 'Front knee stays stacked'], 'Short choppy steps'],
  ['leg-press', 'Leg press', 'Legs', 'Machine', 1, ['Feet mid-platform', 'Lower till 90° at knees', 'Do not lock knees hard'], 'Lower back lifting off the pad'],
  ['hip-thrust', 'Barbell hip thrust', 'Legs', 'Barbell', 2, ['Upper back on bench edge', 'Chin tucked', 'Full hip lockout, squeeze 1 s'], 'Arching the lower back at the top'],
  ['calf-raise', 'Standing calf raise', 'Legs', 'Machine', 1, ['Full stretch at the bottom', 'Rise onto big toe', 'Pause at the top'], 'Bouncing fast reps'],
  ['bulgarian-split-squat', 'Bulgarian split squat', 'Legs', 'Dumbbell', 2, ['Rear foot on bench', 'Torso slightly forward', 'Drive through front heel'], 'Front foot too close to bench'],

  ['ohp', 'Standing overhead press', 'Shoulders', 'Barbell', 2, ['Squeeze glutes', 'Bar path straight up past the face', 'Head through at lockout'], 'Leaning back excessively'],
  ['db-shoulder-press', 'Seated dumbbell press', 'Shoulders', 'Dumbbell', 1, ['Back against pad', 'Dumbbells at ear level', 'Press without clanking'], 'Short range at the bottom'],
  ['lateral-raise', 'Lateral raise', 'Shoulders', 'Dumbbell', 1, ['Lead with elbows', 'Raise to shoulder height', 'Slow 3-second lower'], 'Swinging with the body'],
  ['face-pull', 'Face pull', 'Shoulders', 'Cable', 1, ['Rope at eye level', 'Pull to forehead, elbows high', 'Rotate thumbs back'], 'Using too much weight'],
  ['rear-delt-fly', 'Rear delt fly', 'Shoulders', 'Dumbbell', 1, ['Hinge forward', 'Arms wide, pinkies up', 'No shrugging'], 'Rowing instead of flying'],

  ['barbell-curl', 'Barbell curl', 'Arms', 'Barbell', 1, ['Elbows pinned to sides', 'Full extension at the bottom', 'Squeeze at the top'], 'Swinging the hips'],
  ['hammer-curl', 'Hammer curl', 'Arms', 'Dumbbell', 1, ['Neutral grip', 'Alternate arms', 'Control the lowering'], 'Elbows drifting forward'],
  ['triceps-pushdown', 'Triceps rope pushdown', 'Arms', 'Cable', 1, ['Elbows locked at sides', 'Split the rope at the bottom', 'Slow return'], 'Leaning over the rope'],
  ['skull-crusher', 'EZ-bar skull crusher', 'Arms', 'Barbell', 2, ['Upper arms slightly back', 'Lower to forehead', 'Extend without flaring'], 'Elbows flaring wide'],
  ['diamond-push-up', 'Diamond push-up', 'Arms', 'Bodyweight', 2, ['Hands form a diamond', 'Elbows brush the ribs', 'Full lockout'], 'Hips piking up'],

  ['plank', 'Front plank', 'Core', 'Bodyweight', 1, ['Elbows under shoulders', 'Squeeze glutes and quads', 'Breathe behind the brace'], 'Hips too high'],
  ['dead-bug', 'Dead bug', 'Core', 'Bodyweight', 1, ['Lower back glued down', 'Opposite arm and leg extend', 'Exhale as you reach'], 'Back arching off the floor'],
  ['hanging-knee-raise', 'Hanging knee raise', 'Core', 'Bodyweight', 2, ['Dead hang, shoulders active', 'Curl pelvis up', 'No swinging'], 'Using momentum'],
  ['russian-twist', 'Russian twist', 'Core', 'Dumbbell', 1, ['Lean back 45°', 'Rotate from ribs, not arms', 'Feet down if back hurts'], 'Only moving the arms'],
  ['side-plank', 'Side plank', 'Core', 'Bodyweight', 1, ['Elbow under shoulder', 'Hips stacked and lifted', 'Straight line head to heel'], 'Hips dropping'],

  ['kb-swing', 'Kettlebell swing', 'Full body', 'Kettlebell', 2, ['Hike the bell back', 'Snap hips forward', 'Bell floats to chest height'], 'Squatting the swing'],
  ['burpee', 'Burpee', 'Full body', 'Bodyweight', 2, ['Hands down, jump back', 'Chest to floor', 'Jump and clap overhead'], 'Sloppy plank position'],
  ['thruster', 'Dumbbell thruster', 'Full body', 'Dumbbell', 2, ['Front squat', 'Drive up and press in one move', 'Lock out overhead'], 'Pressing before hips extend'],
  ['farmer-carry', 'Farmer carry', 'Full body', 'Dumbbell', 1, ['Tall posture', 'Shoulders packed', 'Short quick steps'], 'Leaning to one side'],
  ['surya-namaskar', 'Surya namaskar', 'Full body', 'Bodyweight', 1, ['Move with the breath', 'Twelve positions, both sides', 'Soft knees if hamstrings are tight'], 'Holding the breath'],

  ['skipping', 'Rope skipping', 'Cardio', 'Bodyweight', 1, ['Small hops on balls of feet', 'Turn from the wrists', 'Elbows close'], 'Jumping too high'],
  ['mountain-climber', 'Mountain climber', 'Cardio', 'Bodyweight', 1, ['Hands under shoulders', 'Drive knees to chest', 'Hips level'], 'Bouncing hips'],
  ['rowing-erg', 'Rowing machine', 'Cardio', 'Machine', 1, ['Legs, body, arms', 'Arms, body, legs on return', 'Keep 24–28 strokes/min'], 'Pulling with arms first'],
]

export const EXERCISES: Exercise[] = rows.map(([id, name, muscle, equipment, level, cues, mistake]) => ({ id, name, muscle, equipment, level, cues, mistake }))
export const EX_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e])) as Record<string, Exercise>
export const MUSCLES: Muscle[] = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full body', 'Cardio']

export const demoSearchUrl = (name: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' proper form')}`
