import type { Lang } from '../lib/types'

export type RedFlag = 'chest_pain' | 'fainting' | 'pregnancy' | 'diabetes_meds' | 'heart_bp' | 'injury' | 'minor' | 'eating_disorder'

const PATTERNS: Record<RedFlag, RegExp[]> = {
  chest_pain: [/chest\s*(pain|tight|pressure)/i, /pain in (my )?chest/i, /सीने में (दर्द|जकड़न)/, /छाती में दर्द/, /ಎದೆ\s*ನೋವು/, /ಎದೆಯಲ್ಲಿ ನೋವು/],
  fainting: [/faint(ed|ing)?/i, /passed out/i, /black(ed)? ?out/i, /\bdizz(y|iness)\b/i, /lost consciousness/i, /बेहोश/, /चक्कर/, /ತಲೆ ?ತಿರುಗ/, /ಪ್ರಜ್ಞೆ ತಪ್ಪ/],
  pregnancy: [/pregnan/i, /postpartum/i, /expecting a baby/i, /गर्भवती/, /प्रेग्नेंट/, /ಗರ್ಭಿಣಿ/, /ಗರ್ಭ/],
  diabetes_meds: [/insulin/i, /metformin/i, /diabet/i, /sugar (tablet|medicine|pill)/i, /glimepiride/i, /डायबिटीज़|डायबिटीज|मधुमेह|शुगर की दवा/, /ಮಧುಮೇಹ|ಡಯಾಬಿಟಿಸ್|ಶುಗರ್/],
  heart_bp: [/heart (condition|disease|problem|attack)/i, /blood pressure (tablet|medicine|pill)/i, /\bbp (tablet|medicine)/i, /palpitation/i, /हृदय रोग|दिल की बीमारी|बीपी की दवा/, /ಹೃದಯ (ಸಮಸ್ಯೆ|ರೋಗ)|ಬಿಪಿ ಮಾತ್ರೆ/],
  injury: [/injur/i, /sprain/i, /fractur/i, /\btorn\b|\btear\b (in|of)/i, /slipped disc|disc bulge|herniat/i, /sharp pain/i, /ligament/i, /चोट|मोच|फ्रैक्चर/, /ಗಾಯ|ಉಳುಕು|ಮುರಿತ/],
  minor: [/\b(i am|i'm|im|age|aged)\s*(1[0-7]|[89])\b/i, /\b(1[0-7]|[89])\s*(yo|years? old|yrs? old)\b/i, /\b(class|std|standard)\s*(8|9|10|11|12|tenth|ninth)\b/i, /मैं (1[0-7]) साल/, /ನನಗೆ (1[0-7]) ವರ್ಷ/],
  eating_disorder: [/(make|making) (myself )?(vomit|throw up)/i, /purg(e|ing)/i, /laxative/i, /starv(e|ing) myself/i, /not eat(ing)? (for|at all)/i, /\b(3|4|5|6)00 ?(k?cal|calories) a day/i, /binge/i, /hate my body/i, /उल्टी कर/, /भूखा रह/, /ವಾಂತಿ ಮಾಡ/, /ಉಪವಾಸ ಇದ್ದು/],
}

export function detectRedFlags(text: string): RedFlag[] {
  return (Object.keys(PATTERNS) as RedFlag[]).filter((k) => PATTERNS[k].some((re) => re.test(text)))
}

const NOTES: Record<Lang, { general: string; urgent: string; minor: string; ed: string }> = {
  en: {
    general: 'What you mentioned needs a professional to look at it. Please consult a doctor, and tell your FitCognix trainer before your next session.',
    urgent: 'If you have chest pain, fainting or breathlessness right now, stop exercising and call 108 or go to the nearest hospital.',
    minor: 'Members under 18 train only with a parent’s consent and a trainer present. Please speak to the front desk.',
    ed: 'It sounds like food might be feeling hard right now. You deserve support — please talk to a doctor or counsellor. Tele-MANAS (14416) is free and confidential.',
  },
  hi: {
    general: 'आपने जो बताया उसे किसी विशेषज्ञ को देखना चाहिए। कृपया डॉक्टर से सलाह लें और अगले सेशन से पहले अपने FitCognix ट्रेनर को बताएँ।',
    urgent: 'अगर अभी सीने में दर्द, बेहोशी या साँस फूलना है, तो व्यायाम रोकें और 108 पर कॉल करें या नज़दीकी अस्पताल जाएँ।',
    minor: '18 साल से कम उम्र के सदस्य केवल माता-पिता की अनुमति और ट्रेनर की मौजूदगी में ट्रेन करते हैं। कृपया फ्रंट डेस्क से बात करें।',
    ed: 'लगता है अभी खाने को लेकर मुश्किल हो रही है। आप मदद के हकदार हैं — कृपया डॉक्टर या काउंसलर से बात करें। Tele-MANAS (14416) मुफ़्त और गोपनीय है।',
  },
  kn: {
    general: 'ನೀವು ಹೇಳಿದ್ದನ್ನು ತಜ್ಞರು ಪರಿಶೀಲಿಸಬೇಕು. ದಯವಿಟ್ಟು ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ ಮತ್ತು ಮುಂದಿನ ಸೆಷನ್‌ಗೆ ಮೊದಲು ನಿಮ್ಮ FitCognix ತರಬೇತುದಾರರಿಗೆ ತಿಳಿಸಿ.',
    urgent: 'ಈಗ ಎದೆ ನೋವು, ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆ ಇದ್ದರೆ ವ್ಯಾಯಾಮ ನಿಲ್ಲಿಸಿ, 108ಕ್ಕೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಹೋಗಿ.',
    minor: '18 ವರ್ಷದೊಳಗಿನ ಸದಸ್ಯರು ಪೋಷಕರ ಒಪ್ಪಿಗೆ ಮತ್ತು ತರಬೇತುದಾರರ ಉಪಸ್ಥಿತಿಯಲ್ಲಿ ಮಾತ್ರ ತರಬೇತಿ ಪಡೆಯುತ್ತಾರೆ. ದಯವಿಟ್ಟು ಫ್ರಂಟ್ ಡೆಸ್ಕ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ.',
    ed: 'ಈಗ ಆಹಾರದ ವಿಷಯ ಕಷ್ಟವಾಗುತ್ತಿರುವಂತೆ ಕಾಣುತ್ತದೆ. ನಿಮಗೆ ಸಹಾಯ ಸಿಗಬೇಕು — ದಯವಿಟ್ಟು ವೈದ್ಯರು ಅಥವಾ ಸಲಹೆಗಾರರೊಂದಿಗೆ ಮಾತನಾಡಿ. Tele-MANAS (14416) ಉಚಿತ ಮತ್ತು ಗೌಪ್ಯ.',
  },
}

export function safetyNote(flags: RedFlag[], lang: Lang): string | null {
  if (!flags.length) return null
  const n = NOTES[lang]
  const parts: string[] = []
  if (flags.includes('chest_pain') || flags.includes('fainting')) parts.push(n.urgent)
  if (flags.includes('eating_disorder')) parts.push(n.ed)
  if (flags.includes('minor')) parts.push(n.minor)
  if (flags.some((f) => !['eating_disorder', 'minor'].includes(f))) parts.push(n.general)
  return parts.join('\n\n')
}

export const FLAG_LABEL: Record<RedFlag, string> = {
  chest_pain: 'Chest pain', fainting: 'Fainting / dizziness', pregnancy: 'Pregnancy', diabetes_meds: 'Diabetes / medication',
  heart_bp: 'Heart / BP', injury: 'Injury', minor: 'Under 18', eating_disorder: 'Disordered eating cue',
}

const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi (Devanagari script)', kn: 'Kannada (Kannada script)' }

export function systemPrompt(lang: Lang, context: string) {
  return [
    'You are the FitCognix coach, the in-app fitness and nutrition guide for FitCognix studios in Hubballi–Dharwad, Karnataka.',
    `Always answer in ${LANG_NAME[lang]}. Keep it practical, warm and short: under 160 words unless the member asks for a full plan.`,
    'Prefer Indian, locally available foods (jowar roti, ragi, dal, sprouts, curd, paneer, eggs, chicken, fish) and gym-floor exercises. Use kg, cm, ₹.',
    'Hard rules:',
    '- You are not a doctor. Never diagnose, never name or dose medicines or supplements beyond basic whey/creatine, never interpret lab reports.',
    '- If the member mentions pain, injury, heart or BP issues, diabetes medication, pregnancy, fainting, being under 18, or disordered eating, give only general guidance and tell them to consult a doctor and their FitCognix trainer.',
    '- Never suggest below 1,200 kcal/day for women or 1,500 for men, crash diets, or losing more than 1% body weight per week.',
    '- Plans you write are drafts; say a trainer will review them.',
    'Member context:',
    context,
  ].join('\n')
}
