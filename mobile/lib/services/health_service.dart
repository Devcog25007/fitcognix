import 'package:flutter/foundation.dart';
import 'package:health/health.dart';

/// Steps from Google Fit / Health Connect (Android) and Apple Health (iOS).
class HealthService {
  final _health = Health();
  bool _configured = false;

  /// Asks for read access and returns today's steps, or null if unavailable/denied.
  Future<int?> todaySteps() async {
    try {
      if (!_configured) {
        await _health.configure();
        _configured = true;
      }
      final ok = await _health.requestAuthorization([HealthDataType.STEPS], permissions: [HealthDataAccess.READ]);
      if (!ok) return null;
      final now = DateTime.now();
      return await _health.getTotalStepsInInterval(DateTime(now.year, now.month, now.day), now);
    } catch (e) {
      debugPrint('health: $e');
      return null;
    }
  }
}
