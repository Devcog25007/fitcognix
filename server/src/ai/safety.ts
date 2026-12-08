export type RedFlag = 'chest_pain' | 'fainting' | 'pregnancy' | 'diabetes_meds' | 'heart_bp' | 'injury' | 'minor' | 'eating_disorder'

const PATTERNS: Record<RedFlag, RegExp[]> = {
  chest_pain: [/chest\s*(pain|tight|pressure)/i, /सीने में (दर्द|जकड़न)/, /ಎದೆ\s*ನೋವು/],
  fainting: [/faint/i, /passed out/i, /black(ed)? ?out/i, /\bdizz/i, /बेहोश|चक्कर/, /ತಲೆ ?ತಿರುಗ|ಪ್ರಜ್ಞೆ ತಪ್ಪ/],
  pregnancy: [/pregnan|postpartum/i, /गर्भवती|प्रेग्नेंट/, /ಗರ್ಭ/],
  diabetes_meds: [/insulin|metformin|diabet|glimepiride/i, /डायबिटीज|मधुमेह|शुगर की दवा/, /ಮಧುಮೇಹ|ಡಯಾಬಿಟಿಸ್|ಶುಗರ್/],
  heart_bp: [/heart (condition|disease|problem|attack)|palpitation/i, /(blood pressure|bp) (tablet|medicine|pill)/i, /हृदय रोग|बीपी की दवा/, /ಹೃದಯ (ಸಮಸ್ಯೆ|ರೋಗ)/],
  injury: [/injur|sprain|fractur|ligament|slipped disc|herniat|sharp pain/i, /चोट|मोच/, /ಗಾಯ|ಉಳುಕು/],
  minor: [/\b(i am|i'm|age)\s*(1[0-7])\b/i, /\b(1[0-7])\s*(years? old|yo)\b/i],
  eating_disorder: [/(make|making) (myself )?(vomit|throw up)|purg(e|ing)|laxative|starv(e|ing) myself|binge/i, /\b[3-6]00 ?(k?cal|calories) a day/i],
}

export const detectRedFlags = (text: string) => (Object.keys(PATTERNS) as RedFlag[]).filter((k) => PATTERNS[k].some((re) => re.test(text)))

export const SAFETY_SYSTEM = [
  'You are the FitCognix coach for FitCognix studios in Hubballi–Dharwad, Karnataka. Answer in the language the member writes in.',
  'You are not a doctor: never diagnose, never name or dose medicines, never interpret lab reports.',
  'For pain, injury, heart/BP issues, diabetes medication, pregnancy, fainting, under-18 members or disordered eating, give only general guidance and tell them to consult a doctor and their trainer.',
  'Never suggest below 1,200 kcal/day for women or 1,500 for men, or losing more than 1% body weight per week. Plans you write are drafts pending trainer review.',
].join('\n')
