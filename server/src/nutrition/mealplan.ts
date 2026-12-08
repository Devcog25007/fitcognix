/** Server port of web/src/lib/mealplan.ts — same pools and balancing, food values read from the database. */
export interface FoodLite { id: string; name: string; kcal: number; protein: number; carbs: number; fat: number; category: string; serving: string }
type Pick = { foodId: string; qty: number }
export type Slot = 'breakfast' | 'lunch' | 'snack' | 'dinner'
export interface PlanDayMeals { day: string; meals: Record<Slot, Pick[]>; kcal: number; p: number }

export const POOLS: Record<string, Record<string, string[]>> = {
  vegan: {
    bf: ['idli', 'poha-avalakki', 'pesarattu', 'akki-rotti', 'plain-dosa', 'neer-dosa', 'upma'],
    bfSide: ['sambar', 'coconut-chutney', 'groundnut-chutney', 'moong-sprouts-salad'],
    carb: ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'bajra-roti'],
    main: ['rajma-curry', 'chole', 'soya-chunks-curry', 'kadle-kalu-usli', 'toor-dal-plain', 'moong-dal'],
    protein: ['tofu', 'soya-chunks-dry', 'plant-protein', 'roasted-chana'],
    veg: ['soppu-saaru-greens-curry', 'mixed-veg-curry', 'bhindi-fry', 'kosambari', 'cucumber-salad'],
    snack: ['guava', 'banana', 'papaya', 'apple', 'orange', 'roasted-peanuts', 'sprouts-chaat'],
  },
  veg: {
    bf: ['idli', 'poha-avalakki', 'pesarattu', 'thalipeeth', 'set-dosa', 'oats-porridge-with-milk', 'upma'],
    bfSide: ['sambar', 'coconut-chutney', 'curd-dahi', 'moong-sprouts-salad'],
    carb: ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'multigrain-roti'],
    main: ['dal-tadka', 'palak-paneer', 'rajma-curry', 'chole', 'kadle-kalu-usli', 'soya-chunks-curry'],
    protein: ['paneer-bhurji', 'hung-curd', 'greek-yogurt', 'whey-protein', 'low-fat-paneer', 'paneer-tikka'],
    veg: ['soppu-saaru-greens-curry', 'mixed-veg-curry', 'kosambari', 'cucumber-salad', 'raita'],
    snack: ['guava', 'banana', 'papaya', 'apple', 'makhana-roasted', 'roasted-chana', 'buttermilk-majjige'],
  },
  egg: {
    bf: ['masala-omelette', 'egg-bhurji', 'idli', 'poha-avalakki', 'pesarattu', 'oats-porridge-with-milk'],
    bfSide: ['boiled-egg', 'sambar', 'curd-dahi', 'coconut-chutney'],
    carb: ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'multigrain-roti'],
    main: ['egg-curry', 'dal-tadka', 'palak-paneer', 'rajma-curry', 'kadle-kalu-usli'],
    protein: ['egg-whites', 'boiled-egg', 'hung-curd', 'whey-protein', 'paneer-bhurji'],
    veg: ['soppu-saaru-greens-curry', 'mixed-veg-curry', 'kosambari', 'cucumber-salad'],
    snack: ['guava', 'banana', 'papaya', 'apple', 'roasted-chana', 'buttermilk-majjige'],
  },
  nonveg: {
    bf: ['masala-omelette', 'egg-bhurji', 'idli', 'pesarattu', 'poha-avalakki', 'set-dosa'],
    bfSide: ['boiled-egg', 'sambar', 'coconut-chutney', 'curd-dahi'],
    carb: ['jowar-roti-jolada-rotti', 'ragi-mudde', 'brown-rice', 'chapati-phulka', 'steamed-rice'],
    main: ['chicken-curry', 'fish-curry-mangalore-style', 'chicken-sukka', 'egg-curry', 'dal-tadka', 'prawn-masala'],
    protein: ['grilled-chicken-breast', 'tandoori-chicken', 'grilled-fish-bangda', 'egg-whites', 'whey-protein', 'chicken-tikka'],
    veg: ['soppu-saaru-greens-curry', 'kosambari', 'cucumber-salad', 'mixed-veg-curry'],
    snack: ['guava', 'banana', 'papaya', 'apple', 'roasted-chana', 'buttermilk-majjige'],
  },
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function buildWeekPlan(food: Record<string, FoodLite>, diet: string, targetKcal: number, targetProtein: number): PlanDayMeals[] {
  const raw = POOLS[diet.toLowerCase()] ?? POOLS.veg
  const pool = Object.fromEntries(Object.entries(raw).map(([k, ids]) => [k, ids.filter((id) => food[id])])) as Record<string, string[]>
  const at = (k: string, n: number) => pool[k][n % pool[k].length]
  const tally = (picks: Pick[]) => picks.reduce((a, x) => ({ kcal: a.kcal + food[x.foodId].kcal * x.qty, p: a.p + food[x.foodId].protein * x.qty }), { kcal: 0, p: 0 })
  return DAYS.map((day, d) => {
    const meals: Record<Slot, Pick[]> = {
      breakfast: [{ foodId: at('bf', d), qty: 1 }, { foodId: at('bfSide', d + 1), qty: 1 }],
      lunch: [{ foodId: at('carb', d), qty: 2 }, { foodId: at('main', d), qty: 1 }, { foodId: at('veg', d), qty: 1 }],
      snack: [{ foodId: at('snack', d), qty: 1 }, { foodId: at('protein', d + 2), qty: 1 }],
      dinner: [{ foodId: at('carb', d + 2), qty: 1 }, { foodId: at('protein', d), qty: 1 }, { foodId: at('veg', d + 2), qty: 1 }],
    }
    meals.lunch[0].qty = food[meals.lunch[0].foodId].kcal > 150 ? 1 : 2
    let t = tally(Object.values(meals).flat())
    for (let guard = 0; guard < 6 && t.p < targetProtein - 10; guard++) {
      meals.dinner[1].qty = Math.round((meals.dinner[1].qty + 0.5) * 2) / 2
      t = tally(Object.values(meals).flat())
    }
    const carbs = [meals.lunch[0], meals.dinner[0]]
    for (let guard = 0; guard < 8 && Math.abs(t.kcal - targetKcal) > 120; guard++) {
      const c = carbs[guard % 2]
      c.qty = Math.max(0.5, c.qty + (t.kcal < targetKcal ? 0.5 : -0.5))
      t = tally(Object.values(meals).flat())
    }
    return { day, meals, kcal: Math.round(t.kcal), p: Math.round(t.p) }
  })
}

export function groceryList(food: Record<string, FoodLite>, plan: PlanDayMeals[]) {
  const agg = new Map<string, number>()
  for (const d of plan) for (const x of Object.values(d.meals).flat()) agg.set(x.foodId, (agg.get(x.foodId) ?? 0) + x.qty)
  return [...agg.entries()]
    .map(([id, q]) => ({ foodId: id, name: food[id].name, category: food[id].category, serving: food[id].serving, servings: Math.round(q * 2) / 2 }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
}
