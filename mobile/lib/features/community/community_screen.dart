import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/l10n.dart';
import '../../core/theme.dart';
import '../../core/util.dart';
import '../../data/api/api.dart';
import '../../data/app_state.dart';
import '../../data/seed.dart';
import '../../domain/derived.dart';
import '../../state/app_controller.dart';
import '../../state/providers.dart';
import '../../widgets/ui.dart';

class LeaderRow {
  const LeaderRow(this.id, this.name, this.branch, this.points);
  final String id, name, branch;
  final int points;
}

/// Same scoring as the web demo; live mode uses GET /leaderboard instead.
List<LeaderRow> demoLeaderboard(AppState s, {required bool branchOnly}) {
  final st = streak(s);
  final t = todayIso();
  final list = makeRoster()
      .where((m) => !branchOnly || m.branchId == s.profile.branchId)
      .map((m) => LeaderRow(
            m.id,
            m.id == 'me' ? s.profile.name : m.name,
            m.branchId,
            m.id == 'me' ? s.workouts.where((w) => daysBetween(w.date, t) <= 30).length * 40 + st * 10 + 120 : m.visits30 * 38 + (m.id.codeUnitAt(4) % 9) * 11,
          ))
      .toList()
    ..sort((a, b) => b.points.compareTo(a.points));
  return list;
}

class CommunityScreen extends ConsumerStatefulWidget {
  const CommunityScreen({super.key});
  @override
  ConsumerState<CommunityScreen> createState() => _CommunityScreenState();
}

class _CommunityScreenState extends ConsumerState<CommunityScreen> {
  bool _branch = true;
  List<LeaderRow>? _live;

  @override
  void initState() {
    super.initState();
    if (ref.read(appProvider)!.source == DataSource.live) {
      ref.read(apiProvider).leaderboard().then((rows) {
        if (!mounted) return;
        setState(() => _live = [for (final r in rows) LeaderRow(r['me'] == true ? 'me' : '${r['memberId']}', '${r['name']}', '', (r['points'] as num).toInt())]);
      }).catchError((_) {});
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final fc = context.fc;
    final s = ref.watch(appProvider)!;
    final st = streak(s);
    final leaders = _live ?? demoLeaderboard(s, branchOnly: _branch);
    final myRank = leaders.indexWhere((x) => x.id == 'me');
    final shown = leaders.take(10).toList();
    if (myRank >= 10) shown.add(leaders[myRank]);
    final lost = s.body.length > 1 ? s.body.first.weightKg - s.body.last.weightKg : 0;
    final hydrated = s.water.values.where((g) => g >= s.profile.waterGoal).length;
    final badges = [
      (Icons.fitness_center, 'First session', s.workouts.isNotEmpty),
      (Icons.track_changes, '25 sessions', s.workouts.length >= 25),
      (Icons.workspace_premium, '50 sessions', s.workouts.length >= 50),
      (Icons.local_fire_department, '7-day streak', st >= 7),
      (Icons.military_tech, '5 kg down', lost >= 5),
      (Icons.water_drop, 'Hydration hero', hydrated >= 3),
      (Icons.wb_twilight, 'Early bird', false),
      (Icons.groups, 'Class regular', s.classes.where((c) => c.booked.contains('me')).length >= 3),
    ];

    return FcPage(
      title: l.navCommunity,
      eyebrow: '$st-${l.dashDays} ${l.dashStreak.toLowerCase()}',
      slivers: [
        Pad(child: SectionLabel(l.commChallenges)),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          sliver: SliverList.separated(
            itemCount: s.challenges.length,
            separatorBuilder: (_, _) => const Gap(10),
            itemBuilder: (context, i) {
              final c = s.challenges[i];
              final joined = c.joinedOn != null;
              final doneToday = c.lastCheck == todayIso();
              return Rise(
                index: i,
                child: FcCard(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Container(
                        width: 52,
                        height: 52,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: joined ? FcColors.volt : fc.surface2, borderRadius: BorderRadius.circular(14)),
                        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                          Text('${c.days}', style: AppTheme.display(size: 22, color: joined ? FcColors.voltInk : fc.text, height: 1)),
                          Text('DAYS', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w700, letterSpacing: 1, color: joined ? FcColors.voltInk : fc.text3)),
                        ]),
                      ),
                      const Gap(12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(c.title, style: context.tt.titleMedium),
                          Text(c.metric, style: context.tt.bodySmall),
                        ]),
                      ),
                    ]),
                    if (joined) ...[
                      const Gap(12),
                      Row(children: [
                        Expanded(child: Bar(value: c.doneDays / c.days, height: 8)),
                        const Gap(10),
                        Text('${c.doneDays}/${c.days}', style: context.tt.labelMedium),
                      ]),
                    ],
                    const Gap(12),
                    Align(
                      alignment: Alignment.centerRight,
                      child: !joined
                          ? OutlinedButton(onPressed: () => _act(() => ref.read(appProvider.notifier).joinChallenge(c.id)), child: Text(l.commJoin))
                          : FilledButton.icon(
                              onPressed: doneToday || c.doneDays >= c.days ? null : () => _act(() => ref.read(appProvider.notifier).markChallenge(c.id)),
                              icon: Icon(doneToday ? Icons.check : Icons.check_circle_outline, size: 18),
                              label: Text(doneToday ? l.commonDone : l.commMarkToday),
                            ),
                    ),
                  ]),
                ),
              );
            },
          ),
        ),
        Pad(top: 16, child: SectionLabel(l.commLeaderboard, trailing: _live != null ? null : Seg<bool>(value: _branch, options: [(true, branchById[s.profile.branchId]?.name ?? 'Branch'), (false, l.commonAll)], onChanged: (v) => setState(() => _branch = v)))),
        Pad(
          child: FcCard(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Column(children: [
              for (final (i, r) in shown.indexed)
                Container(
                  color: r.id == 'me' ? fc.accentSoft : null,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  child: Row(children: [
                    SizedBox(
                      width: 34,
                      child: Text('${r.id == 'me' ? myRank + 1 : i + 1}', style: AppTheme.display(size: 20, color: i < 3 ? fc.accentText : fc.text3)),
                    ),
                    Avatar(initials(r.name), size: 34, highlight: r.id == 'me'),
                    const Gap(10),
                    Expanded(child: Text(r.name, style: context.tt.titleSmall?.copyWith(fontWeight: r.id == 'me' ? FontWeight.w800 : null))),
                    if (r.branch.isNotEmpty && !_branch) Padding(padding: const EdgeInsets.only(right: 8), child: Text(branchById[r.branch]?.name ?? '', style: context.tt.bodySmall)),
                    Num(fmtNum(r.points), size: 18, unit: 'pts'),
                  ]),
                ),
            ]),
          ),
        ),
        Pad(top: 8, child: SectionLabel(l.commBadges, trailing: Text('${badges.where((b) => b.$3).length}/${badges.length}', style: context.tt.labelMedium))),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          sliver: SliverGrid.count(
            crossAxisCount: 4,
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 0.78,
            children: [
              for (final (icon, name, got) in badges)
                Opacity(
                  opacity: got ? 1 : 0.38,
                  child: Column(children: [
                    Container(
                      width: 58,
                      height: 58,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: got ? FcColors.volt : fc.surface2,
                        border: Border.all(color: got ? FcColors.volt : fc.line),
                        boxShadow: got ? [BoxShadow(color: FcColors.volt.withValues(alpha: 0.3), blurRadius: 14)] : null,
                      ),
                      child: Icon(icon, color: got ? FcColors.voltInk : fc.text3),
                    ),
                    const Gap(6),
                    Text(name, textAlign: TextAlign.center, maxLines: 2, style: context.tt.bodySmall?.copyWith(fontSize: 10.5)),
                  ]),
                ),
            ],
          ),
        ),
      ],
    );
  }

  Future<void> _act(Future<void> Function() f) async {
    HapticFeedback.mediumImpact();
    try {
      await f();
    } on ApiException catch (e) {
      if (mounted) toast(context, e.message);
    }
  }
}
