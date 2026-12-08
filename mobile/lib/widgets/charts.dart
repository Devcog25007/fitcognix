import 'package:fl_chart/fl_chart.dart';
import 'package:material_ui/material_ui.dart';

import '../core/theme.dart';

/// Smooth volt line with a soft fill; x is the index, labels optional.
class TrendLine extends StatelessWidget {
  const TrendLine({super.key, required this.values, this.height = 140, this.color = FcColors.volt, this.labels, this.showDots = false, this.target});
  final List<double> values;
  final double height;
  final Color color;
  final List<String>? labels;
  final bool showDots;
  final double? target;

  @override
  Widget build(BuildContext context) {
    final fc = context.fc;
    if (values.isEmpty) return SizedBox(height: height);
    var lo = values.reduce((a, b) => a < b ? a : b);
    var hi = values.reduce((a, b) => a > b ? a : b);
    if (target != null) {
      lo = lo < target! ? lo : target!;
      hi = hi > target! ? hi : target!;
    }
    final pad = (hi - lo).abs() < 0.001 ? 1.0 : (hi - lo) * 0.18;
    return SizedBox(
      height: height,
      child: LineChart(
        LineChartData(
          minY: lo - pad,
          maxY: hi + pad,
          gridData: FlGridData(show: true, drawVerticalLine: false, getDrawingHorizontalLine: (_) => FlLine(color: fc.chartGrid, strokeWidth: 1)),
          borderData: FlBorderData(show: false),
          titlesData: FlTitlesData(
            topTitles: const AxisTitles(),
            rightTitles: const AxisTitles(),
            leftTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 34,
                getTitlesWidget: (v, m) => v == m.max || v == m.min ? const SizedBox.shrink() : Text(v.toStringAsFixed(v.abs() >= 100 ? 0 : 1), style: context.tt.bodySmall?.copyWith(fontSize: 10, color: fc.text3)),
              ),
            ),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: labels != null,
                reservedSize: 22,
                interval: labels == null ? 1 : (labels!.length / 5).ceilToDouble().clamp(1, 99),
                getTitlesWidget: (v, m) {
                  final i = v.round();
                  if (labels == null || i < 0 || i >= labels!.length || v != i.toDouble()) return const SizedBox.shrink();
                  return Padding(padding: const EdgeInsets.only(top: 6), child: Text(labels![i], style: context.tt.bodySmall?.copyWith(fontSize: 10, color: fc.text3)));
                },
              ),
            ),
          ),
          extraLinesData: target == null
              ? null
              : ExtraLinesData(horizontalLines: [HorizontalLine(y: target!, color: fc.text3, strokeWidth: 1, dashArray: [4, 4])]),
          lineBarsData: [
            LineChartBarData(
              spots: [for (var i = 0; i < values.length; i++) FlSpot(i.toDouble(), values[i])],
              isCurved: true,
              curveSmoothness: 0.3,
              preventCurveOverShooting: true,
              color: color,
              barWidth: 2.6,
              dotData: FlDotData(show: showDots),
              belowBarData: BarAreaData(
                show: true,
                gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [color.withValues(alpha: 0.28), color.withValues(alpha: 0)]),
              ),
            ),
          ],
        ),
        duration: const Duration(milliseconds: 600),
      ),
    );
  }
}

/// Simple vertical bars (7-day intake, weekly volume).
class Bars extends StatelessWidget {
  const Bars({super.key, required this.values, required this.labels, this.height = 150, this.target, this.highlightLast = true});
  final List<double> values;
  final List<String> labels;
  final double height;
  final double? target;
  final bool highlightLast;

  @override
  Widget build(BuildContext context) {
    final fc = context.fc;
    final maxV = [...values, target ?? 0].fold<double>(1, (a, b) => a > b ? a : b) * 1.15;
    return SizedBox(
      height: height,
      child: BarChart(
        BarChartData(
          maxY: maxV,
          gridData: const FlGridData(show: false),
          borderData: FlBorderData(show: false),
          barTouchData: BarTouchData(enabled: false),
          titlesData: FlTitlesData(
            topTitles: const AxisTitles(),
            rightTitles: const AxisTitles(),
            leftTitles: const AxisTitles(),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 22,
                getTitlesWidget: (v, m) => Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(labels[v.toInt()], style: context.tt.bodySmall?.copyWith(fontSize: 10, color: fc.text3)),
                ),
              ),
            ),
          ),
          extraLinesData: target == null ? null : ExtraLinesData(horizontalLines: [HorizontalLine(y: target!, color: fc.text3, strokeWidth: 1, dashArray: [4, 4])]),
          barGroups: [
            for (var i = 0; i < values.length; i++)
              BarChartGroupData(x: i, barRods: [
                BarChartRodData(
                  toY: values[i],
                  width: 18,
                  borderRadius: BorderRadius.circular(5),
                  color: highlightLast && i == values.length - 1 ? FcColors.volt : (context.isDark ? fc.lineStrong : fc.text3.withValues(alpha: 0.5)),
                ),
              ]),
          ],
        ),
        duration: const Duration(milliseconds: 600),
      ),
    );
  }
}
