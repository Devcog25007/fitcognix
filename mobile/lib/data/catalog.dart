import 'dart:convert';

import 'package:flutter/services.dart';

import 'models.dart';

/// Reference content bundled with the app (generated from web/src/data by tool/port_web_data.ts):
/// 134 Indian foods, 43 exercises, 6 programmes.
class Catalog {
  Catalog({required this.foods, required this.exercises, required this.programmes})
      : foodById = {for (final f in foods) f.id: f},
        exerciseById = {for (final e in exercises) e.id: e},
        programmeById = {for (final p in programmes) p.id: p};

  final List<Food> foods;
  final List<Exercise> exercises;
  final List<Programme> programmes;
  final Map<String, Food> foodById;
  final Map<String, Exercise> exerciseById;
  final Map<String, Programme> programmeById;

  static const muscles = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full body', 'Cardio'];

  String exerciseName(String id) => exerciseById[id]?.name ?? id.replaceAll('-', ' ');

  static Catalog fromJsonStrings({required String foods, required String exercises, required String programmes}) => Catalog(
        foods: (jsonDecode(foods) as List).map((e) => Food.fromJson(e as Json)).toList(),
        exercises: (jsonDecode(exercises) as List).map((e) => Exercise.fromJson(e as Json)).toList(),
        programmes: (jsonDecode(programmes) as List).map((e) => Programme.fromJson(e as Json)).toList(),
      );

  static Future<Catalog> load([AssetBundle? bundle]) async {
    final b = bundle ?? rootBundle;
    final r = await Future.wait([
      b.loadString('assets/data/foods.json'),
      b.loadString('assets/data/exercises.json'),
      b.loadString('assets/data/programmes.json'),
    ]);
    return fromJsonStrings(foods: r[0], exercises: r[1], programmes: r[2]);
  }
}
