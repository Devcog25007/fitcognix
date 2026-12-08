import '../../core/util.dart';
import '../../data/api/api.dart';
import '../../data/app_state.dart';
import '../../data/catalog.dart';
import '../../domain/derived.dart';
import '../../domain/meal_plan.dart';
import '../../domain/safety.dart';

class CoachReply {
  const CoachReply({required this.text, required this.provider, required this.flags, required this.offline, this.model = ''});
  final String text, provider, model;
  final List<RedFlag> flags;
  final bool offline;
}

String memberContext(Catalog cat, AppState s) {
  final p = s.profile;
  final w = s.body.isNotEmpty ? s.body.last.weightKg : p.weightKg;
  return [
    'Name: ${p.firstName}, ${p.age}, ${p.gender}, ${p.heightCm.round()} cm, $w kg (BMI ${bmi(w, p.heightCm).toStringAsFixed(1)}).',
    'Goal: ${p.goal.replaceAll('_', ' ')}. Level: ${p.level}. Diet: ${p.diet.name}. Targets: ${p.targetKcal} kcal, ${p.targetProtein} g protein.',
    'Programme: ${cat.programmeById[p.programmeId]?.name ?? 'none'}. Health questionnaire flagged: ${p.doctorFlag ? 'YES — keep advice conservative' : 'no'}.',
  ].join('\n');
}

String analysisPrompt(WeekStats w, int kcal, int protein) => '''Here is my last 7 days from the FitCognix app. Analyse it like a coach: what went well, what to fix, and 3 specific actions for next week. Max 150 words, bullet points.
- Training sessions: ${w.sessions} (previous week ${w.prevSessions}), ${w.minutes} minutes total
- Training volume: ${w.volumeKg} kg (previous week ${w.prevVolumeKg} kg)
- Food logged on ${w.loggedDays}/7 days; average ${w.avgKcal} kcal (target $kcal), ${w.avgProtein} g protein (target $protein)
- Water: ${w.waterAvg} glasses/day average
- Weight: ${w.weightPrev} → ${w.weightNow} kg''';

/// Talks to the AI gateway on the FitCognix server only (keys never live on the phone).
/// Falls back to the rule-based offline coach in demo mode or when the server is unreachable.
class CoachService {
  CoachService(this.api, this.cat);
  final FitCognixApi api;
  final Catalog cat;

  Future<CoachReply> ask(AppState s, String question, {String task = 'chat', int? maxTokens}) async {
    final flags = detectRedFlags(question);
    if (s.source == DataSource.live) {
      try {
        final history = s.chat.reversed.take(8).toList().reversed;
        final r = await api.complete(task: task, maxTokens: maxTokens, messages: [
          {'role': 'system', 'content': systemPrompt(s.lang, memberContext(cat, s))},
          for (final m in history) {'role': m.role, 'content': m.text},
          {'role': 'user', 'content': question},
        ]);
        final serverFlags = ((r['flags'] as List?) ?? const []).map((e) => flagFromServer('$e')).whereType<RedFlag>();
        return CoachReply(
          text: '${r['text']}',
          provider: '${r['providerName'] ?? r['provider'] ?? 'FitCognix'}',
          model: '${r['model'] ?? ''}',
          flags: {...flags, ...serverFlags}.toList(),
          offline: false,
        );
      } on ApiException {
        // fall through to offline coach
      }
    }
    return CoachReply(text: offlineAnswer(s.lang, question), provider: 'Offline coach', flags: flags, offline: true);
  }

  /// Offline drafts for demo mode, built from the bundled programmes and food DB.
  String offlineWorkoutDraft(AppState s) {
    final prog = cat.programmeById[s.profile.programmeId];
    if (prog == null) return '';
    final b = StringBuffer('${prog.name} — next 4 weeks (draft)\n\n');
    for (final d in prog.days) {
      b.writeln('${d.name} — ${d.focus}');
      for (final it in d.items) {
        b.writeln('  ${cat.exerciseName(it.ex)} — ${it.sets}×${it.reps} — rest ${it.rest}s');
      }
      b.writeln();
    }
    b.writeln('Progression: add 1 rep per set each week; when you hit the top of the range on every set, add 2.5 kg and restart at the bottom. Deload week 4 (−40% volume).');
    return b.toString();
  }

  String offlineDietDraft(AppState s) {
    final p = s.profile;
    final d = buildWeekPlan(cat, p.diet, p.targetKcal, p.targetProtein).first;
    final b = StringBuffer('One-day plan · ${p.targetKcal} kcal · ${p.targetProtein} g protein · ${p.diet.name} (draft)\n\n');
    for (final e in d.meals.entries) {
      final name = e.key.name[0].toUpperCase() + e.key.name.substring(1);
      b.writeln('$name — ${e.value.map((x) => '${x.qty % 1 == 0 ? x.qty.toInt() : x.qty} × ${cat.foodById[x.foodId]?.name ?? x.foodId}').join(', ')}');
    }
    b.writeln('\nTotal ≈ ${d.kcal} kcal · ${d.p} g protein');
    return b.toString();
  }
}
