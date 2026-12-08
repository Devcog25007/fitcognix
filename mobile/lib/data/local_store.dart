import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'app_state.dart';
import 'models.dart';

/// On-device cache of the whole AppState plus an outbox of writes that still need
/// to reach the server. JSON in shared_preferences keeps the app dependency-light;
/// the state is small (a few hundred KB at most). Photos are files, not in here.
class LocalStore {
  LocalStore(this.prefs);
  final SharedPreferences prefs;

  static const _stateKey = 'fitcognix:state';
  static const _outboxKey = 'fitcognix:outbox';

  AppState? loadState() {
    final raw = prefs.getString(_stateKey);
    if (raw == null) return null;
    try {
      return AppState.fromJson(jsonDecode(raw) as Json);
    } catch (_) {
      return null; // corrupt or older shape: start fresh
    }
  }

  Future<void> saveState(AppState s) => prefs.setString(_stateKey, jsonEncode(s.toJson()));
  Future<void> clearState() => prefs.remove(_stateKey);

  List<OutboxOp> loadOutbox() {
    final raw = prefs.getString(_outboxKey);
    if (raw == null) return [];
    try {
      return (jsonDecode(raw) as List).map((e) => OutboxOp.fromJson(e as Json)).toList();
    } catch (_) {
      return [];
    }
  }

  Future<void> saveOutbox(List<OutboxOp> ops) => prefs.setString(_outboxKey, jsonEncode(ops.map((o) => o.toJson()).toList()));
}

/// A pending write. Kinds: workout, meal, mealDelete, water, progress.
class OutboxOp {
  OutboxOp(this.kind, this.payload, {DateTime? at}) : at = at ?? DateTime.now();
  final String kind;
  final Json payload;
  final DateTime at;
  Json toJson() => {'kind': kind, 'payload': payload, 'at': at.toIso8601String()};
  factory OutboxOp.fromJson(Json j) => OutboxOp(j['kind'] as String, j['payload'] as Json, at: DateTime.tryParse('${j['at']}'));
}
