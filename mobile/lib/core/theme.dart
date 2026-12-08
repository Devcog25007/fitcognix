import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

import 'config.dart';

/// The FitCognix visual identity, ported from web/src/styles/app.css:
/// volt (#D4FF3A) on near-black, Barlow Condensed for display, Inter for body.
class FcColors {
  FcColors._();
  static const volt = Color(0xFFD4FF3A);
  static const voltInk = Color(0xFF0D0F04);
  static const danger = Color(0xFFFF5A36);
  static const warn = Color(0xFFFFB020);
  static const ok = Color(0xFF5FD08B);
  static const info = Color(0xFF7CC4FF);
  static const violet = Color(0xFFB79CFF);
}

/// Surface palette that flips with brightness; read it with `context.fc`.
@immutable
class FcPalette extends ThemeExtension<FcPalette> {
  const FcPalette({
    required this.bg,
    required this.bgRaise,
    required this.surface,
    required this.surface2,
    required this.line,
    required this.lineStrong,
    required this.text,
    required this.text2,
    required this.text3,
    required this.accentText,
    required this.accentSoft,
    required this.chartGrid,
  });

  final Color bg, bgRaise, surface, surface2, line, lineStrong, text, text2, text3, accentText, accentSoft, chartGrid;

  static const dark = FcPalette(
    bg: Color(0xFF0B0B0C),
    bgRaise: Color(0xFF111113),
    surface: Color(0xFF151517),
    surface2: Color(0xFF1C1C1F),
    line: Color(0xFF26262A),
    lineStrong: Color(0xFF3A3A40),
    text: Color(0xFFF2F1EC),
    text2: Color(0xFFA9A8A1),
    text3: Color(0xFF6F6E69),
    accentText: FcColors.volt,
    accentSoft: Color(0x1AD4FF3A),
    chartGrid: Color(0xFF232327),
  );

  static const light = FcPalette(
    bg: Color(0xFFF3F2ED),
    bgRaise: Color(0xFFECEBE5),
    surface: Color(0xFFFFFFFF),
    surface2: Color(0xFFF6F5F1),
    line: Color(0xFFE2E0D8),
    lineStrong: Color(0xFFCBC9C0),
    text: Color(0xFF111112),
    text2: Color(0xFF57564F),
    text3: Color(0xFF8B8A83),
    accentText: Color(0xFF4A6600),
    accentSoft: Color(0x1F78A000),
    chartGrid: Color(0xFFEBE9E2),
  );

  @override
  FcPalette copyWith() => this;

  @override
  FcPalette lerp(ThemeExtension<FcPalette>? other, double t) {
    if (other is! FcPalette) return this;
    Color l(Color a, Color b) => Color.lerp(a, b, t)!;
    return FcPalette(
      bg: l(bg, other.bg),
      bgRaise: l(bgRaise, other.bgRaise),
      surface: l(surface, other.surface),
      surface2: l(surface2, other.surface2),
      line: l(line, other.line),
      lineStrong: l(lineStrong, other.lineStrong),
      text: l(text, other.text),
      text2: l(text2, other.text2),
      text3: l(text3, other.text3),
      accentText: l(accentText, other.accentText),
      accentSoft: l(accentSoft, other.accentSoft),
      chartGrid: l(chartGrid, other.chartGrid),
    );
  }
}

extension FcContext on BuildContext {
  FcPalette get fc => Theme.of(this).extension<FcPalette>()!;
  TextTheme get tt => Theme.of(this).textTheme;
  bool get isDark => Theme.of(this).brightness == Brightness.dark;
}

class AppTheme {
  AppTheme._();

  static TextStyle display({double size = 32, FontWeight weight = FontWeight.w700, Color? color, double height = 0.95}) {
    final base = TextStyle(fontSize: size, fontWeight: weight, color: color, height: height, letterSpacing: 0.4);
    return AppConfig.useGoogleFonts ? GoogleFonts.barlowCondensed(textStyle: base) : base;
  }

  static TextTheme _text(FcPalette p) {
    TextStyle body(double s, FontWeight w, Color c, {double h = 1.45, double ls = 0}) {
      final base = TextStyle(fontSize: s, fontWeight: w, color: c, height: h, letterSpacing: ls);
      return AppConfig.useGoogleFonts ? GoogleFonts.inter(textStyle: base) : base;
    }

    return TextTheme(
      displayLarge: display(size: 56, color: p.text),
      displayMedium: display(size: 44, color: p.text),
      displaySmall: display(size: 34, color: p.text),
      headlineMedium: display(size: 28, color: p.text),
      headlineSmall: display(size: 22, color: p.text, height: 1.05),
      titleLarge: display(size: 22, color: p.text, height: 1.1),
      titleMedium: body(15, FontWeight.w600, p.text),
      titleSmall: body(13, FontWeight.w600, p.text),
      bodyLarge: body(15, FontWeight.w400, p.text),
      bodyMedium: body(14, FontWeight.w400, p.text),
      bodySmall: body(12, FontWeight.w400, p.text2),
      labelLarge: body(14, FontWeight.w600, p.text),
      labelMedium: body(12, FontWeight.w600, p.text2, ls: 0.4),
      labelSmall: body(11, FontWeight.w600, p.text3, ls: 1.4),
    );
  }

  static ThemeData build(Brightness b) {
    final p = b == Brightness.dark ? FcPalette.dark : FcPalette.light;
    final scheme = ColorScheme(
      brightness: b,
      primary: b == Brightness.dark ? FcColors.volt : const Color(0xFF111112),
      onPrimary: b == Brightness.dark ? FcColors.voltInk : FcColors.volt,
      secondary: FcColors.volt,
      onSecondary: FcColors.voltInk,
      error: FcColors.danger,
      onError: Colors.white,
      surface: p.surface,
      onSurface: p.text,
      surfaceContainerHighest: p.surface2,
      outline: p.line,
      outlineVariant: p.line,
    );
    final text = _text(p);
    final radius = BorderRadius.circular(14);
    return ThemeData(
      useMaterial3: true,
      brightness: b,
      colorScheme: scheme,
      scaffoldBackgroundColor: p.bg,
      canvasColor: p.bg,
      textTheme: text,
      extensions: [p],
      dividerTheme: DividerThemeData(color: p.line, thickness: 1, space: 1),
      splashFactory: InkSparkle.splashFactory,
      appBarTheme: AppBarTheme(
        backgroundColor: p.bg,
        surfaceTintColor: Colors.transparent,
        foregroundColor: p.text,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: display(size: 24, color: p.text, height: 1),
      ),
      cardTheme: CardThemeData(
        color: p.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(borderRadius: radius, side: BorderSide(color: p.line)),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: FcColors.volt,
          foregroundColor: FcColors.voltInk,
          minimumSize: const Size(48, 50),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: text.labelLarge?.copyWith(fontWeight: FontWeight.w700, letterSpacing: 0.3),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: p.text,
          minimumSize: const Size(48, 46),
          side: BorderSide(color: p.lineStrong),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: text.labelLarge,
        ),
      ),
      textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(foregroundColor: p.accentText, textStyle: text.labelLarge)),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: p.surface2,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        labelStyle: text.bodyMedium?.copyWith(color: p.text2),
        hintStyle: text.bodyMedium?.copyWith(color: p.text3),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: p.line)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: p.line)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: FcColors.volt, width: 1.6)),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: p.surface2,
        selectedColor: FcColors.volt,
        side: BorderSide(color: p.line),
        labelStyle: text.labelMedium?.copyWith(color: p.text),
        secondaryLabelStyle: text.labelMedium?.copyWith(color: FcColors.voltInk),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
        showCheckmark: false,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: p.bgRaise,
        surfaceTintColor: Colors.transparent,
        indicatorColor: p.accentSoft,
        height: 68,
        labelTextStyle: WidgetStateProperty.resolveWith((s) => text.labelMedium?.copyWith(
              color: s.contains(WidgetState.selected) ? p.text : p.text3,
              fontSize: 11,
            )),
        iconTheme: WidgetStateProperty.resolveWith(
          (s) => IconThemeData(color: s.contains(WidgetState.selected) ? p.accentText : p.text3, size: 24),
        ),
      ),
      tabBarTheme: TabBarThemeData(
        labelColor: p.text,
        unselectedLabelColor: p.text3,
        indicatorColor: FcColors.volt,
        dividerColor: p.line,
        labelStyle: text.labelLarge,
        tabAlignment: TabAlignment.start,
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: p.surface,
        surfaceTintColor: Colors.transparent,
        showDragHandle: true,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      ),
      dialogTheme: DialogThemeData(backgroundColor: p.surface, surfaceTintColor: Colors.transparent),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: p.text,
        contentTextStyle: text.bodyMedium?.copyWith(color: p.bg),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? FcColors.voltInk : p.text3),
        trackColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? FcColors.volt : p.surface2),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(color: FcColors.volt),
      pageTransitionsTheme: const PageTransitionsTheme(builders: {
        TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
        TargetPlatform.iOS: FadeForwardsPageTransitionsBuilder(),
      }),
    );
  }
}
