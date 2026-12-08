import 'package:material_ui/material_ui.dart';

import '../l10n/gen/app_localizations.dart';

export '../l10n/gen/app_localizations.dart';

extension L10nX on BuildContext {
  AppLocalizations get l => AppLocalizations.of(this);
}

/// Localised goal label for the goal ids used across the app.
String goalLabel(AppLocalizations l, String goal) => switch (goal) {
      'fat_loss' => l.goalFatLoss,
      'weight_gain' => l.goalWeightGain,
      'strength' => l.goalStrength,
      'bodybuilding' => l.goalBodybuilding,
      'transformation' => l.goalTransformation,
      _ => l.goalGeneral,
    };

const langLabel = {'en': 'English', 'hi': 'हिन्दी', 'kn': 'ಕನ್ನಡ'};
const speechLocale = {'en': 'en-IN', 'hi': 'hi-IN', 'kn': 'kn-IN'};
