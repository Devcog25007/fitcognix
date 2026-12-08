import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/l10n.dart';
import '../../core/theme.dart';
import '../../core/util.dart';
import '../../data/catalog.dart';
import '../../data/models.dart';
import '../../domain/derived.dart';
import '../../state/app_controller.dart';
import '../../state/providers.dart';
import '../../widgets/charts.dart';
import '../../widgets/ui.dart';

class TrainScreen extends ConsumerStatefulWidget {
  const TrainScreen({super.key});
  @override
  ConsumerState<TrainScreen> createState() => _TrainScreenState();
}

class _TrainScreenState extends ConsumerState<TrainScreen> {
  int _tab = 0;
  String _muscle = 'All';
  String _q = '';

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final s = ref.watch(appProvider)!;
    final cat = ref.watch(catalogProvider);
    return FcPage(
      title: l.navTrain,
      eyebrow: cat.programmeById[s.profile.programmeId]?.name,
      slivers: [
        Pad(child: Seg<int>(value: _tab, scroll: true, options: [(0, l.trainProgrammes), (1, l.trainLibrary), (2, l.trainPrs)], onChanged: (v) => setState(() => _tab = v))),
        ...switch (_tab) {
          0 => _programmes(context, s.profile.programmeId, cat),
          1 => _library(context, cat),
          _ => _history(context, cat),
        },
      ],
    );
  }

  List<Widget> _programmes(BuildContext context, String currentId, Catalog cat) {
    final l = context.l;
    final current = cat.programmeById[currentId];
    final today = planDayFor(cat, currentId);
    return [
      if (current != null)
        Pad(
          child: Rise(
            child: FcCard(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                CardTitle(l.trainCurrent, icon: Icons.flag_outlined, trailing: Tag(current.level, color: context.fc.accentText)),
                Text(current.name.toUpperCase(), style: context.tt.displaySmall),
                const Gap(4),
                Text(current.blurb, style: context.tt.bodyMedium?.copyWith(color: context.fc.text2)),
                const Gap(8),
                Text('${current.weeks} weeks · ${current.perWeek}×/week', style: context.tt.bodySmall),
                const Gap(14),
                for (final d in current.days) _DayTile(day: d, cat: cat, isToday: today?.name == d.name),
              ]),
            ),
          ),
        ),
      Pad(child: SectionLabel(l.trainProgrammes)),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverList.separated(
          itemCount: cat.programmes.length,
          separatorBuilder: (_, _) => const Gap(10),
          itemBuilder: (context, i) {
            final p = cat.programmes[i];
            final sel = p.id == currentId;
            return Rise(
              index: i,
              child: FcCard(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Expanded(child: Text(p.name.toUpperCase(), style: AppTheme.display(size: 24, color: context.fc.text, height: 1))),
                    Tag(p.level),
                  ]),
                  const Gap(6),
                  Text(p.blurb, style: context.tt.bodySmall),
                  const Gap(8),
                  Wrap(spacing: 6, runSpacing: 6, children: [
                    Tag('${p.weeks} wk'),
                    Tag('${p.perWeek}×/wk'),
                    for (final g in p.goals) Tag(goalLabel(l, g), color: context.fc.accentText),
                  ]),
                  const Gap(10),
                  sel
                      ? Row(children: [Icon(Icons.check_circle, color: context.fc.accentText, size: 18), const Gap(6), Text(l.trainCurrent, style: context.tt.labelMedium)])
                      : OutlinedButton(onPressed: () => ref.read(appProvider.notifier).setProgramme(p.id), child: Text(l.trainUseProgramme)),
                ]),
              ),
            );
          },
        ),
      ),
    ];
  }

  List<Widget> _library(BuildContext context, Catalog cat) {
    final list = cat.exercises
        .where((e) => (_muscle == 'All' || e.muscle == _muscle) && (_q.isEmpty || e.name.toLowerCase().contains(_q.toLowerCase())))
        .toList();
    return [
      Pad(
        child: TextField(
          onChanged: (v) => setState(() => _q = v),
          decoration: InputDecoration(prefixIcon: const Icon(Icons.search), hintText: context.l.commonSearch),
        ),
      ),
      Pad(child: Seg<String>(value: _muscle, scroll: true, options: [('All', context.l.commonAll), for (final m in Catalog.muscles) (m, m)], onChanged: (v) => setState(() => _muscle = v))),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverList.separated(
          itemCount: list.length,
          separatorBuilder: (_, _) => const Gap(8),
          itemBuilder: (context, i) {
            final e = list[i];
            return FcCard(
              padding: const EdgeInsets.all(14),
              onTap: () => showExerciseSheet(context, e),
              child: Row(children: [
                Container(
                  width: 44,
                  height: 44,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: context.fc.surface2, borderRadius: BorderRadius.circular(12)),
                  child: Text(e.muscle.substring(0, 2).toUpperCase(), style: AppTheme.display(size: 18, color: context.fc.accentText, height: 1)),
                ),
                const Gap(12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(e.name, style: context.tt.titleSmall),
                    Text('${e.muscle} · ${e.equipment}', style: context.tt.bodySmall),
                  ]),
                ),
                Row(children: [for (var k = 1; k <= 3; k++) Icon(Icons.circle, size: 7, color: k <= e.level ? FcColors.volt : context.fc.line)]),
              ]),
            );
          },
        ),
      ),
    ];
  }

  List<Widget> _history(BuildContext context, Catalog cat) {
    final l = context.l;
    final s = ref.watch(appProvider)!;
    final best = bestLifts(s.workouts).entries.toList()..sort((a, b) => b.value.e1rm.compareTo(a.value.e1rm));
    final now = DateTime.now();
    final monday = addDays(now, -weekdayIdx(now));
    final weeks = [
      for (var w = 7; w >= 0; w--)
        () {
          final start = isoDate(addDays(monday, -7 * w));
          final end = isoDate(addDays(monday, -7 * w + 6));
          return s.workouts.where((x) => x.date.compareTo(start) >= 0 && x.date.compareTo(end) <= 0).fold<double>(0, (a, x) => a + x.volume) / 1000;
        }(),
    ];
    final recent = [...s.workouts]..sort((a, b) => b.date.compareTo(a.date));
    return [
      Pad(
        child: FcCard(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            CardTitle(l.trainVolume, icon: Icons.bar_chart, trailing: Text('tonnes', style: context.tt.bodySmall)),
            Bars(values: weeks, labels: [for (var w = 7; w >= 0; w--) w == 0 ? 'Now' : '-$w']),
          ]),
        ),
      ),
      Pad(child: SectionLabel(l.trainPrs)),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverList.separated(
          itemCount: best.length.clamp(0, 10),
          separatorBuilder: (_, _) => const Gap(8),
          itemBuilder: (context, i) {
            final b = best[i];
            return FcCard(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Row(children: [
                SizedBox(width: 26, child: Text('${i + 1}', style: AppTheme.display(size: 20, color: i < 3 ? context.fc.accentText : context.fc.text3))),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(cat.exerciseName(b.key), style: context.tt.titleSmall),
                    Text('${b.value.kg.toStringAsFixed(b.value.kg % 1 == 0 ? 0 : 1)} kg × ${b.value.reps} · ${fmtDate(b.value.date)}', style: context.tt.bodySmall),
                  ]),
                ),
                Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Num(b.value.e1rm.toStringAsFixed(0), size: 24, unit: 'kg'),
                  Text('e1RM', style: context.tt.labelSmall),
                ]),
              ]),
            );
          },
        ),
      ),
      Pad(top: 12, child: SectionLabel(l.trainHistory)),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverList.separated(
          itemCount: recent.length.clamp(0, 12),
          separatorBuilder: (_, _) => const Gap(8),
          itemBuilder: (context, i) {
            final w = recent[i];
            return FcCard(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(w.dayName, style: context.tt.titleSmall),
                    Text('${fmtDate(w.date, 'EEE d MMM')} · ${w.minutes} min · ${w.entries.length} exercises', style: context.tt.bodySmall),
                  ]),
                ),
                Num(fmtNum(w.volume.round()), size: 20, unit: 'kg'),
              ]),
            );
          },
        ),
      ),
    ];
  }
}

class _DayTile extends StatelessWidget {
  const _DayTile({required this.day, required this.cat, required this.isToday});
  final PlanDay day;
  final Catalog cat;
  final bool isToday;

  @override
  Widget build(BuildContext context) {
    final fc = context.fc;
    return Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        tilePadding: EdgeInsets.zero,
        childrenPadding: const EdgeInsets.only(bottom: 8),
        title: Row(children: [
          Text(day.name, style: context.tt.titleSmall),
          if (isToday) ...[const Gap(8), Tag(context.l.commonToday, color: FcColors.volt, filled: true)],
        ]),
        subtitle: Text(day.focus, style: context.tt.bodySmall),
        children: [
          for (final it in day.items)
            ListTile(
              dense: true,
              contentPadding: EdgeInsets.zero,
              onTap: () {
                final e = cat.exerciseById[it.ex];
                if (e != null) showExerciseSheet(context, e);
              },
              title: Text(cat.exerciseName(it.ex), style: context.tt.bodyMedium),
              trailing: Text('${it.sets} × ${it.reps}${it.rest > 0 ? ' · ${it.rest}s' : ''}', style: context.tt.labelMedium?.copyWith(color: fc.text2)),
            ),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: () => context.push('/session?day=${Uri.encodeQueryComponent(day.name)}'),
              icon: const Icon(Icons.play_arrow_rounded),
              label: Text(context.l.dashStart),
            ),
          ),
        ],
      ),
    );
  }
}

void showExerciseSheet(BuildContext context, Exercise e) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    builder: (context) => Padding(
      padding: const EdgeInsets.fromLTRB(22, 0, 22, 28),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(e.name.toUpperCase(), style: context.tt.displaySmall),
        const Gap(8),
        Wrap(spacing: 6, children: [Tag(e.muscle, color: context.fc.accentText), Tag(e.equipment), Tag(['', 'Beginner', 'Intermediate', 'Advanced'][e.level])]),
        const Gap(18),
        CardTitle('Cues', icon: Icons.record_voice_over_outlined),
        for (final (i, c) in e.cues.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                width: 22,
                height: 22,
                alignment: Alignment.center,
                decoration: const BoxDecoration(color: FcColors.volt, shape: BoxShape.circle),
                child: Text('${i + 1}', style: const TextStyle(color: FcColors.voltInk, fontWeight: FontWeight.w700, fontSize: 12)),
              ),
              const Gap(10),
              Expanded(child: Text(c, style: context.tt.bodyMedium)),
            ]),
          ),
        const Gap(8),
        Note(e.mistake, kind: NoteKind.warn, title: 'Common mistake'),
      ]),
    ),
  );
}
