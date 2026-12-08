import 'dart:math' as math;

import 'package:intl/intl.dart';

/// Date and number helpers. Dates are stored as local `yyyy-MM-dd` strings,
/// the same shape the web prototype uses, so seed data and exports line up.
String isoDate(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

String todayIso([DateTime? now]) => isoDate(now ?? DateTime.now());

DateTime parseIso(String s) => DateTime.parse(s.length == 10 ? '${s}T00:00:00' : s);

DateTime addDays(DateTime d, int n) => DateTime(d.year, d.month, d.day + n, d.hour, d.minute);

int daysBetween(String a, String b) => parseIso(b).difference(parseIso(a)).inHours ~/ 24;

/// Monday = 0, matching the web schedule tables.
int weekdayIdx([DateTime? d]) => (d ?? DateTime.now()).weekday - 1;

final _inr = NumberFormat.decimalPattern('en_IN');

String rupees(num n) => '₹${_inr.format(n.round())}';
String fmtNum(num n) => _inr.format(n);
String fmtDate(String s, [String pattern = 'd MMM']) => DateFormat(pattern).format(parseIso(s));

String initials(String name) =>
    name.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join();

double clampD(double n, double a, double b) => math.max(a, math.min(b, n));

/// Body-mass index.
double bmi(double kg, double cm) => kg / math.pow(cm / 100, 2);

/// Asian cut-offs (WHO expert consultation, 2004), used across the web app.
String bmiBand(double b) => b < 18.5
    ? 'Underweight'
    : b < 23
        ? 'Normal'
        : b < 25
            ? 'Overweight'
            : 'Obese';

double _log10(num x) => math.log(x) / math.ln10;

/// US Navy body-fat estimate (%), measurements in cm. Returns NaN if inputs are insufficient.
double navyBodyFat(String gender, double heightCm, double waistCm, double neckCm, [double? hipCm]) {
  if (gender == 'female') {
    if (hipCm == null) return double.nan;
    return 495 / (1.29579 - 0.35004 * _log10(waistCm + hipCm - neckCm) + 0.221 * _log10(heightCm)) - 450;
  }
  if (waistCm <= neckCm) return double.nan;
  return 495 / (1.0324 - 0.19077 * _log10(waistCm - neckCm) + 0.15456 * _log10(heightCm)) - 450;
}

/// Mifflin–St Jeor basal metabolic rate.
double bmr(String gender, double kg, double cm, int age) => 10 * kg + 6.25 * cm - 5 * age + (gender == 'female' ? -161 : 5);

/// Calorie target as in the web onboarding: BMR × 1.45, adjusted for goal, with a safety floor.
int calorieTarget({required String gender, required double kg, required double cm, required int age, required String goal}) {
  final tdee = bmr(gender, kg, cm, age) * 1.45;
  final adj = switch (goal) {
    'fat_loss' => -450,
    'weight_gain' || 'bodybuilding' => 350,
    'transformation' => -250,
    _ => 0,
  };
  final floor = gender == 'female' ? 1300 : 1600;
  return math.max(floor, ((tdee + adj) / 50).round() * 50);
}

int proteinTarget(double kg, String goal) => (kg * (goal == 'general' ? 1.4 : 1.8)).round();

/// Epley estimated one-rep max.
double e1rm(double kg, int reps) => kg * (1 + reps / 30);

/// Invoice GST split (CGST + SGST 9 % each, intra-state Karnataka), from a GST-inclusive price.
({double taxable, double cgst, double sgst}) gstSplit(num total) {
  final taxable = total / 1.18;
  final half = (total - taxable) / 2;
  return (taxable: taxable, cgst: half, sgst: half);
}
