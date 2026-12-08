export type Lang = 'en' | 'hi' | 'kn'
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

/** Localised safety notes — same text as web/src/ai/safety.ts. */
export const NOTES: Record<Lang, { general: string; urgent: string; minor: string; ed: string }> = {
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

/** Picks the script the member typed in when no language is given. */
export const detectLang = (text: string): Lang => (/[\u0C80-\u0CFF]/.test(text) ? 'kn' : /[\u0900-\u097F]/.test(text) ? 'hi' : 'en')

export function safetyNote(flags: RedFlag[], lang: Lang): string | null {
  if (!flags.length) return null
  const n = NOTES[lang] ?? NOTES.en
  const parts: string[] = []
  if (flags.includes('chest_pain') || flags.includes('fainting')) parts.push(n.urgent)
  if (flags.includes('eating_disorder')) parts.push(n.ed)
  if (flags.includes('minor')) parts.push(n.minor)
  if (flags.some((f) => !['eating_disorder', 'minor'].includes(f))) parts.push(n.general)
  return parts.join('\n\n')
}

/**
 * Output guard: models occasionally name drugs or doses despite the system prompt.
 * Lines that look like prescriptions are removed and replaced with a referral.
 */
const RX = [/\b\d+(\.\d+)?\s?(mg|mcg|iu|units?)\b/i, /\b(metformin|insulin|glimepiride|atorvastatin|amlodipine|levothyroxine|ozempic|semaglutide|tirzepatide|steroid|anabolic|clenbuterol|sarms?)\b/i, /\byou (have|might have|probably have) (a |an )?(diabetes|hernia|tear|fracture|disc|thyroid|pcos|pcod)/i]
export function guardOutput(text: string): { text: string; redacted: boolean } {
  let redacted = false
  const lines = text.split('\n').filter((l) => {
    const bad = RX.some((r) => r.test(l))
    if (bad) redacted = true
    return !bad
  })
  return { text: redacted ? lines.join('\n') + '\n\n_(Medicine, dosage or diagnosis details removed — please ask your doctor.)_' : text, redacted }
}

export const PLAN_DISCLAIMER = 'Draft written by AI — Reviewed by trainer: pending. Do not start until your FitCognix trainer approves it.'
