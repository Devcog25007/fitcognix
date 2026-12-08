// 7-day Indian meal plan + grocery list, ported from web/src/lib/mealplan.ts.
import '../data/catalog.dart';
import '../data/models.dart';

class Pick {
  Pick(this.foodId, this.qty);
  final String foodId;
  double qty;
}

class PlanDayMeals {
  PlanDayMeals(this.day, this.meals, this.kcal, this.p);
  final String day;
  final Map<MealSlot, List<Pick>> meals;
  final int kcal, p;
}

const _pools = <Diet, Map<String, List<String>>>{
  Diet.vegan: {
    'bf': ['idli', 'poha-avalakki', 'pesarattu', 'akki-rotti', 'plain-dosa', 'neer-dosa', 'upma'],
    'bfSide': ['sambar', 'coconut-chutney', 'groundnut-chutney', 'moong-sprouts-salad'],
    'carb': ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'bajra-roti'],
    'main': ['rajma-curry', 'chole', 'soya-chunks-curry', 'kadle-kalu-usli', 'toor-dal-plain', 'moong-dal'],
    'protein': ['tofu', 'soya-chunks-dry', 'plant-protein', 'roasted-chana'],
    'veg': ['soppu-saaru-greens-curry', 'mixed-veg-curry', 'bhindi-fry', 'kosambari', 'cucumber-salad'],
    'snack': ['guava', 'banana', 'papaya', 'apple', 'orange', 'roasted-peanuts', 'sprouts-chaat'],
  },
  Diet.veg: {
    'bf': ['idli', 'poha-avalakki', 'pesarattu', 'thalipeeth', 'set-dosa', 'oats-porridge-with-milk', 'upma'],
    'bfSide': ['sambar', 'coconut-chutney', 'curd-dahi', 'moong-sprouts-salad'],
    'carb': ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'multigrain-roti'],
    'main': ['dal-tadka', 'palak-paneer', 'rajma-curry', 'chole', 'kadle-kalu-usli', 'soya-chunks-curry'],
    'protein': ['paneer-bhurji', 'hung-curd', 'greek-yogurt', 'whey-protein', 'low-fat-paneer', 'paneer-tikka'],
    'veg': ['soppu-saaru-greens-curry', 'mixed-veg-curry', 'kosambari', 'cucumber-salad', 'raita'],
    'snack': ['guava', 'banana', 'papaya', 'apple', 'makhana-roasted', 'roasted-chana', 'buttermilk-majjige'],
  },
  Diet.egg: {
    'bf': ['masala-omelette', 'egg-bhurji', 'idli', 'poha-avalakki', 'pesarattu', 'oats-porridge-with-milk'],
    'bfSide': ['boiled-egg', 'sambar', 'curd-dahi', 'coconut-chutney'],
    'carb': ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'multigrain-roti'],
    'main': ['egg-curry', 'dal-tadka', 'palak-paneer', 'rajma-curry', 'kadle-kalu-usli'],
    'protein': ['egg-whites', 'boiled-egg', 'hung-curd', 'whey-protein', 'paneer-bhurji'],
    'veg': ['soppu-saaru-greens-curry', 'mixed-veg-curry', 'kosambari', 'cucumber-salad'],
    'snack': ['guava', 'banana', 'papaya', 'apple', 'roasted-chana', 'buttermilk-majjige'],
  },
  Diet.nonveg: {
    'bf': ['masala-omelette', 'egg-bhurji', 'idli', 'pesarattu', 'poha-avalakki', 'set-dosa'],
    'bfSide': ['boiled-egg', 'sambar', 'coconut-chutney', 'curd-dahi'],
    'carb': ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'steamed-rice'],
    'main': ['chicken-curry', 'fish-curry-mangalore-style', 'chicken-sukka', 'egg-curry', 'dal-tadka', 'prawn-masala'],
    'protein': ['grilled-chicken-breast', 'tandoori-chicken', 'grilled-fish-bangda', 'egg-whites', 'whey-protein', 'chicken-tikka'],
    'veg': ['soppu-saaru-greens-curry', 'kosambari', 'cucumber-salad', 'mixed-veg-curry'],
    'snack': ['guava', 'banana', 'papaya', 'apple', 'roasted-chana', 'buttermilk-majjige'],
  },
};

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

List<PlanDayMeals> buildWeekPlan(Catalog cat, Diet diet, int targetKcal, int targetProtein) {
  final pool = _pools[diet]!;
  String at(String k, int n) => pool[k]![n % pool[k]!.length];
  ({double kcal, double p}) tally(Iterable<Pick> picks) => picks.fold((kcal: 0.0, p: 0.0), (a, x) {
        final f = cat.foodById[x.foodId];
        return f == null ? a : (kcal: a.kcal + f.kcal * x.qty, p: a.p + f.p * x.qty);
      });

  return [
    for (var d = 0; d < weekDays.length; d++)
      () {
        final meals = <MealSlot, List<Pick>>{
          MealSlot.breakfast: [Pick(at('bf', d), 1), Pick(at('bfSide', d + 1), 1)],
          MealSlot.lunch: [Pick(at('carb', d), 2), Pick(at('main', d), 1), Pick(at('veg', d), 1)],
          MealSlot.snack: [Pick(at('snack', d), 1), Pick(at('protein', d + 2), 1)],
          MealSlot.dinner: [Pick(at('carb', d + 2), 1), Pick(at('protein', d), 1), Pick(at('veg', d + 2), 1)],
        };
        final lunchCarb = cat.foodById[meals[MealSlot.lunch]![0].foodId];
        meals[MealSlot.lunch]![0].qty = (lunchCarb?.kcal ?? 0) > 150 ? 1 : 2;
        Iterable<Pick> all() => meals.values.expand((e) => e);
        var t = tally(all());
        for (var guard = 0; guard < 6 && t.p < targetProtein - 10; guard++) {
          final pr = meals[MealSlot.dinner]![1];
          pr.qty = ((pr.qty + 0.5) * 2).round() / 2;
          t = tally(all());
        }
        final carbs = [meals[MealSlot.lunch]![0], meals[MealSlot.dinner]![0]];
        for (var guard = 0; guard < 8 && (t.kcal - targetKcal).abs() > 120; guard++) {
          final dir = t.kcal < targetKcal ? 0.5 : -0.5;
          final c = carbs[guard % 2];
          c.qty = (c.qty + dir) < 0.5 ? 0.5 : c.qty + dir;
          t = tally(all());
        }
        return PlanDayMeals(weekDays[d], meals, t.kcal.round(), t.p.round());
      }(),
  ];
}

class GroceryItem {
  const GroceryItem(this.food, this.servings);
  final Food food;
  final double servings;
}

List<GroceryItem> groceryList(Catalog cat, List<PlanDayMeals> plan) {
  final agg = <String, double>{};
  for (final d in plan) {
    for (final x in d.meals.values.expand((e) => e)) {
      agg[x.foodId] = (agg[x.foodId] ?? 0) + x.qty;
    }
  }
  final items = [
    for (final e in agg.entries)
      if (cat.foodById[e.key] != null) GroceryItem(cat.foodById[e.key]!, (e.value * 2).round() / 2),
  ];
  items.sort((a, b) {
    final c = a.food.cat.compareTo(b.food.cat);
    return c != 0 ? c : a.food.name.compareTo(b.food.name);
  });
  return items;
}
