// Red-flag detector and localised safety notes, ported from web/src/ai/safety.ts.
// The server applies the same layer; the app runs it too so the note shows
// instantly and also in offline/demo mode.

enum RedFlag { chestPain, fainting, pregnancy, diabetesMeds, heartBp, injury, minor, eatingDisorder }

RegExp _ci(String p) => RegExp(p, caseSensitive: false, unicode: true);
RegExp _u(String p) => RegExp(p, unicode: true);

final Map<RedFlag, List<RegExp>> _patterns = {
  RedFlag.chestPain: [_ci(r'chest\s*(pain|tight|pressure)'), _ci(r'pain in (my )?chest'), _u(r'सीने में (दर्द|जकड़न)'), _u(r'छाती में दर्द'), _u(r'ಎದೆ\s*ನೋವು'), _u(r'ಎದೆಯಲ್ಲಿ ನೋವು')],
  RedFlag.fainting: [_ci(r'faint(ed|ing)?'), _ci(r'passed out'), _ci(r'black(ed)? ?out'), _ci(r'\bdizz(y|iness)\b'), _ci(r'lost consciousness'), _u(r'बेहोश'), _u(r'चक्कर'), _u(r'ತಲೆ ?ತಿರುಗ'), _u(r'ಪ್ರಜ್ಞೆ ತಪ್ಪ')],
  RedFlag.pregnancy: [_ci(r'pregnan'), _ci(r'postpartum'), _ci(r'expecting a baby'), _u(r'गर्भवती'), _u(r'प्रेग्नेंट'), _u(r'ಗರ್ಭಿಣಿ'), _u(r'ಗರ್ಭ')],
  RedFlag.diabetesMeds: [_ci(r'insulin'), _ci(r'metformin'), _ci(r'diabet'), _ci(r'sugar (tablet|medicine|pill)'), _ci(r'glimepiride'), _u(r'डायबिटीज़|डायबिटीज|मधुमेह|शुगर की दवा'), _u(r'ಮಧುಮೇಹ|ಡಯಾಬಿಟಿಸ್|ಶುಗರ್')],
  RedFlag.heartBp: [_ci(r'heart (condition|disease|problem|attack)'), _ci(r'blood pressure (tablet|medicine|pill)'), _ci(r'\bbp (tablet|medicine)'), _ci(r'palpitation'), _u(r'हृदय रोग|दिल की बीमारी|बीपी की दवा'), _u(r'ಹೃದಯ (ಸಮಸ್ಯೆ|ರೋಗ)|ಬಿಪಿ ಮಾತ್ರೆ')],
  RedFlag.injury: [_ci(r'injur'), _ci(r'sprain'), _ci(r'fractur'), _ci(r'\btorn\b|\btear\b (in|of)'), _ci(r'slipped disc|disc bulge|herniat'), _ci(r'sharp pain'), _ci(r'ligament'), _u(r'चोट|मोच|फ्रैक्चर'), _u(r'ಗಾಯ|ಉಳುಕು|ಮುರಿತ')],
  RedFlag.minor: [_ci(r"\b(i am|i'm|im|age|aged)\s*(1[0-7]|[89])\b"), _ci(r'\b(1[0-7]|[89])\s*(yo|years? old|yrs? old)\b'), _ci(r'\b(class|std|standard)\s*(8|9|10|11|12|tenth|ninth)\b'), _u(r'मैं (1[0-7]) साल'), _u(r'ನನಗೆ (1[0-7]) ವರ್ಷ')],
  RedFlag.eatingDisorder: [_ci(r'(make|making) (myself )?(vomit|throw up)'), _ci(r'purg(e|ing)'), _ci(r'laxative'), _ci(r'starv(e|ing) myself'), _ci(r'not eat(ing)? (for|at all)'), _ci(r'\b(3|4|5|6)00 ?(k?cal|calories) a day'), _ci(r'binge'), _ci(r'hate my body'), _u(r'उल्टी कर'), _u(r'भूखा रह'), _u(r'ವಾಂತಿ ಮಾಡ'), _u(r'ಉಪವಾಸ ಇದ್ದು')],
};

List<RedFlag> detectRedFlags(String text) => RedFlag.values.where((k) => _patterns[k]!.any((re) => re.hasMatch(text))).toList();

const _notes = {
  'en': {
    'general': 'What you mentioned needs a professional to look at it. Please consult a doctor, and tell your FitCognix trainer before your next session.',
    'urgent': 'If you have chest pain, fainting or breathlessness right now, stop exercising and call 108 or go to the nearest hospital.',
    'minor': 'Members under 18 train only with a parent’s consent and a trainer present. Please speak to the front desk.',
    'ed': 'It sounds like food might be feeling hard right now. You deserve support — please talk to a doctor or counsellor. Tele-MANAS (14416) is free and confidential.',
  },
  'hi': {
    'general': 'आपने जो बताया उसे किसी विशेषज्ञ को देखना चाहिए। कृपया डॉक्टर से सलाह लें और अगले सेशन से पहले अपने FitCognix ट्रेनर को बताएँ।',
    'urgent': 'अगर अभी सीने में दर्द, बेहोशी या साँस फूलना है, तो व्यायाम रोकें और 108 पर कॉल करें या नज़दीकी अस्पताल जाएँ।',
    'minor': '18 साल से कम उम्र के सदस्य केवल माता-पिता की अनुमति और ट्रेनर की मौजूदगी में ट्रेन करते हैं। कृपया फ्रंट डेस्क से बात करें।',
    'ed': 'लगता है अभी खाने को लेकर मुश्किल हो रही है। आप मदद के हकदार हैं — कृपया डॉक्टर या काउंसलर से बात करें। Tele-MANAS (14416) मुफ़्त और गोपनीय है।',
  },
  'kn': {
    'general': 'ನೀವು ಹೇಳಿದ್ದನ್ನು ತಜ್ಞರು ಪರಿಶೀಲಿಸಬೇಕು. ದಯವಿಟ್ಟು ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ ಮತ್ತು ಮುಂದಿನ ಸೆಷನ್‌ಗೆ ಮೊದಲು ನಿಮ್ಮ FitCognix ತರಬೇತುದಾರರಿಗೆ ತಿಳಿಸಿ.',
    'urgent': 'ಈಗ ಎದೆ ನೋವು, ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆ ಇದ್ದರೆ ವ್ಯಾಯಾಮ ನಿಲ್ಲಿಸಿ, 108ಕ್ಕೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಹೋಗಿ.',
    'minor': '18 ವರ್ಷದೊಳಗಿನ ಸದಸ್ಯರು ಪೋಷಕರ ಒಪ್ಪಿಗೆ ಮತ್ತು ತರಬೇತುದಾರರ ಉಪಸ್ಥಿತಿಯಲ್ಲಿ ಮಾತ್ರ ತರಬೇತಿ ಪಡೆಯುತ್ತಾರೆ. ದಯವಿಟ್ಟು ಫ್ರಂಟ್ ಡೆಸ್ಕ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ.',
    'ed': 'ಈಗ ಆಹಾರದ ವಿಷಯ ಕಷ್ಟವಾಗುತ್ತಿರುವಂತೆ ಕಾಣುತ್ತದೆ. ನಿಮಗೆ ಸಹಾಯ ಸಿಗಬೇಕು — ದಯವಿಟ್ಟು ವೈದ್ಯರು ಅಥವಾ ಸಲಹೆಗಾರರೊಂದಿಗೆ ಮಾತನಾಡಿ. Tele-MANAS (14416) ಉಚಿತ ಮತ್ತು ಗೌಪ್ಯ.',
  },
};

/// The note follows the script the member typed in, falling back to the app language.
String noteLang(String text, String appLang) {
  if (RegExp(r'[\u0C80-\u0CFF]').hasMatch(text)) return 'kn';
  if (RegExp(r'[\u0900-\u097F]').hasMatch(text)) return 'hi';
  return appLang;
}

String? safetyNote(List<RedFlag> flags, String lang) {
  if (flags.isEmpty) return null;
  final n = _notes[lang] ?? _notes['en']!;
  final parts = <String>[];
  if (flags.contains(RedFlag.chestPain) || flags.contains(RedFlag.fainting)) parts.add(n['urgent']!);
  if (flags.contains(RedFlag.eatingDisorder)) parts.add(n['ed']!);
  if (flags.contains(RedFlag.minor)) parts.add(n['minor']!);
  if (flags.any((f) => f != RedFlag.eatingDisorder && f != RedFlag.minor)) parts.add(n['general']!);
  return parts.join('\n\n');
}

const flagLabel = {
  RedFlag.chestPain: 'Chest pain',
  RedFlag.fainting: 'Fainting / dizziness',
  RedFlag.pregnancy: 'Pregnancy',
  RedFlag.diabetesMeds: 'Diabetes / medication',
  RedFlag.heartBp: 'Heart / BP',
  RedFlag.injury: 'Injury',
  RedFlag.minor: 'Under 18',
  RedFlag.eatingDisorder: 'Disordered eating cue',
};

/// Maps the server's snake_case flag names (ai.service) back to the enum.
RedFlag? flagFromServer(String s) => switch (s) {
      'chest_pain' => RedFlag.chestPain,
      'fainting' => RedFlag.fainting,
      'pregnancy' => RedFlag.pregnancy,
      'diabetes_meds' => RedFlag.diabetesMeds,
      'heart_bp' => RedFlag.heartBp,
      'injury' => RedFlag.injury,
      'minor' => RedFlag.minor,
      'eating_disorder' => RedFlag.eatingDisorder,
      _ => null,
    };

const _langName = {'en': 'English', 'hi': 'Hindi (Devanagari script)', 'kn': 'Kannada (Kannada script)'};

String systemPrompt(String lang, String context) => [
      'You are the FitCognix coach, the in-app fitness and nutrition guide for FitCognix studios in Hubballi–Dharwad, Karnataka.',
      'Always answer in ${_langName[lang] ?? 'English'}. Keep it practical, warm and short: under 160 words unless the member asks for a full plan.',
      'Prefer Indian, locally available foods (jowar roti, ragi, dal, sprouts, curd, paneer, eggs, chicken, fish) and gym-floor exercises. Use kg, cm, ₹.',
      'Hard rules:',
      '- You are not a doctor. Never diagnose, never name or dose medicines or supplements beyond basic whey/creatine, never interpret lab reports.',
      '- If the member mentions pain, injury, heart or BP issues, diabetes medication, pregnancy, fainting, being under 18, or disordered eating, give only general guidance and tell them to consult a doctor and their FitCognix trainer.',
      '- Never suggest below 1,200 kcal/day for women or 1,500 for men, crash diets, or losing more than 1% body weight per week.',
      '- Plans you write are drafts; say a trainer will review them.',
      'Member context:',
      context,
    ].join('\n');

const _offline = {
  'en': {
    'head': 'Offline coach —',
    'train': 'Stick to your programme: add one rep or 2.5 kg when every set is clean. Leave 1–2 reps in the tank on compounds.',
    'food': 'Build each plate around protein first — eggs, chicken, fish, paneer, dal or curd — then jowar/ragi or rice, then vegetables. Aim for your protein target daily.',
    'sleep': 'Recovery: 7–8 hours of sleep, 8–10k steps on rest days, and 2.5–3 L of water.',
    'other': 'Connect to the FitCognix server for full answers from the coach.',
  },
  'hi': {
    'head': 'ऑफ़लाइन कोच —',
    'train': 'अपने प्रोग्राम पर टिके रहें: जब हर सेट साफ़ हो, तब एक रेप या 2.5 किग्रा बढ़ाएँ।',
    'food': 'हर थाली में पहले प्रोटीन रखें — अंडा, चिकन, मछली, पनीर, दाल या दही — फिर ज्वार/रागी या चावल, फिर सब्ज़ी।',
    'sleep': 'रिकवरी: 7–8 घंटे नींद, आराम के दिन 8–10 हज़ार कदम, 2.5–3 लीटर पानी।',
    'other': 'पूरे जवाब के लिए FitCognix सर्वर से जुड़ें।',
  },
  'kn': {
    'head': 'ಆಫ್‌ಲೈನ್ ಕೋಚ್ —',
    'train': 'ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮವನ್ನು ಪಾಲಿಸಿ: ಎಲ್ಲಾ ಸೆಟ್‌ಗಳು ಸರಿಯಾಗಿದ್ದಾಗ ಒಂದು ರೆಪ್ ಅಥವಾ 2.5 ಕೆ.ಜಿ ಹೆಚ್ಚಿಸಿ.',
    'food': 'ಪ್ರತಿ ತಟ್ಟೆಯಲ್ಲಿ ಮೊದಲು ಪ್ರೋಟೀನ್ — ಮೊಟ್ಟೆ, ಕೋಳಿ, ಮೀನು, ಪನೀರ್, ಬೇಳೆ ಅಥವಾ ಮೊಸರು — ನಂತರ ಜೋಳ/ರಾಗಿ ಅಥವಾ ಅನ್ನ, ನಂತರ ತರಕಾರಿ.',
    'sleep': 'ಚೇತರಿಕೆ: 7–8 ಗಂಟೆ ನಿದ್ರೆ, ವಿಶ್ರಾಂತಿ ದಿನ 8–10 ಸಾವಿರ ಹೆಜ್ಜೆ, 2.5–3 ಲೀಟರ್ ನೀರು.',
    'other': 'ಪೂರ್ಣ ಉತ್ತರಗಳಿಗಾಗಿ FitCognix ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕಿಸಿ.',
  },
};

String offlineAnswer(String lang, String question) {
  final o = _offline[lang] ?? _offline['en']!;
  final q = question.toLowerCase();
  final parts = [o['head']!];
  if (RegExp(r'eat|food|diet|protein|meal|kcal|calor|खाना|डाइट|ಆಹಾರ|ಊಟ', unicode: true).hasMatch(q)) {
    parts.add(o['food']!);
  } else if (RegExp(r'sleep|rest|sore|recover|नींद|ನಿದ್ರೆ', unicode: true).hasMatch(q)) {
    parts.add(o['sleep']!);
  } else {
    parts.add(o['train']!);
  }
  parts.add(o['other']!);
  return parts.join('\n\n');
}
