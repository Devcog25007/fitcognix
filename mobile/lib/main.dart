import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'data/catalog.dart';
import 'data/local_store.dart';
import 'services/push.dart';
import 'state/app_controller.dart';
import 'state/providers.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(statusBarColor: Colors.transparent, systemNavigationBarColor: Colors.transparent));

  final results = await Future.wait([Catalog.load(), SharedPreferences.getInstance()]);
  final catalog = results[0] as Catalog;
  final prefs = results[1] as SharedPreferences;
  final initial = LocalStore(prefs).loadState();

  // Firebase is optional: without google-services.json / GoogleService-Info.plist this is a no-op.
  unawaited(PushService.instance.init());

  runApp(ProviderScope(
    overrides: [
      catalogProvider.overrideWithValue(catalog),
      prefsProvider.overrideWithValue(prefs),
      initialStateProvider.overrideWithValue(initial),
    ],
    child: const FitCognixApp(),
  ));
}
