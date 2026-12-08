export type Diet = 'vegan' | 'veg' | 'egg' | 'nonveg'
export type FoodCategory = 'Breakfast' | 'Rice & Roti' | 'Curry & Dal' | 'Protein' | 'Snacks' | 'Fruits' | 'Drinks' | 'Sweets' | 'Sides'

export interface Food {
  id: string
  name: string
  serving: string
  kcal: number
  p: number
  c: number
  f: number
  diet: Diet
  cat: FoodCategory
}

type Row = [string, string, number, number, number, number, Diet, FoodCategory]

const rows: Row[] = [
  ['Idli', '2 pieces (80 g)', 116, 4, 24, 0.4, 'vegan', 'Breakfast'],
  ['Plain dosa', '1 medium', 133, 3.5, 22, 3.7, 'vegan', 'Breakfast'],
  ['Masala dosa', '1 medium', 287, 6, 41, 11, 'veg', 'Breakfast'],
  ['Benne dosa (Davangere)', '1 piece', 260, 5, 30, 13, 'veg', 'Breakfast'],
  ['Set dosa', '3 small', 270, 7, 48, 5, 'veg', 'Breakfast'],
  ['Neer dosa', '2 pieces', 150, 2.5, 30, 2, 'vegan', 'Breakfast'],
  ['Rava idli', '2 pieces', 190, 5, 28, 6, 'veg', 'Breakfast'],
  ['Upma', '1 bowl (200 g)', 250, 6, 38, 8, 'veg', 'Breakfast'],
  ['Poha (Avalakki)', '1 plate (180 g)', 270, 5, 45, 8, 'vegan', 'Breakfast'],
  ['Uttapam', '1 medium', 210, 6, 34, 5, 'veg', 'Breakfast'],
  ['Pesarattu', '1 piece', 190, 10, 28, 4, 'vegan', 'Breakfast'],
  ['Aloo paratha', '1 piece', 290, 6, 40, 12, 'veg', 'Breakfast'],
  ['Thalipeeth', '1 piece', 220, 7, 30, 8, 'veg', 'Breakfast'],
  ['Akki rotti', '1 piece', 200, 4, 34, 5, 'vegan', 'Breakfast'],
  ['Medu vada', '2 pieces', 270, 9, 26, 15, 'vegan', 'Breakfast'],
  ['Girmit (Hubballi)', '1 plate', 310, 7, 44, 12, 'vegan', 'Snacks'],
  ['Mirchi bajji', '2 pieces', 250, 4, 24, 15, 'vegan', 'Snacks'],
  ['Oats porridge with milk', '1 bowl', 230, 9, 34, 6, 'veg', 'Breakfast'],
  ['Ragi malt', '1 glass (250 ml)', 180, 6, 30, 4, 'veg', 'Drinks'],
  ['Moong sprouts salad', '1 bowl (150 g)', 140, 10, 22, 1, 'vegan', 'Sides'],

  ['Steamed rice', '1 cup cooked (150 g)', 195, 4, 43, 0.4, 'vegan', 'Rice & Roti'],
  ['Brown rice', '1 cup cooked', 216, 5, 45, 1.8, 'vegan', 'Rice & Roti'],
  ['Jeera rice', '1 cup', 240, 4.5, 42, 6, 'veg', 'Rice & Roti'],
  ['Curd rice', '1 bowl (200 g)', 260, 7, 40, 7, 'veg', 'Rice & Roti'],
  ['Lemon rice (Chitranna)', '1 bowl', 280, 5, 46, 9, 'vegan', 'Rice & Roti'],
  ['Bisi bele bath', '1 bowl (250 g)', 330, 10, 52, 9, 'veg', 'Rice & Roti'],
  ['Vangi bath', '1 bowl', 300, 6, 48, 9, 'vegan', 'Rice & Roti'],
  ['Puliyogare', '1 bowl', 310, 6, 50, 10, 'vegan', 'Rice & Roti'],
  ['Veg pulao', '1 bowl', 290, 6, 46, 9, 'veg', 'Rice & Roti'],
  ['Chicken biryani', '1 plate (300 g)', 500, 26, 58, 18, 'nonveg', 'Rice & Roti'],
  ['Mutton biryani', '1 plate (300 g)', 560, 27, 56, 24, 'nonveg', 'Rice & Roti'],
  ['Egg biryani', '1 plate', 450, 17, 60, 15, 'egg', 'Rice & Roti'],
  ['Veg biryani', '1 plate', 390, 9, 62, 12, 'veg', 'Rice & Roti'],
  ['Ragi mudde', '1 ball (150 g)', 200, 4.5, 42, 1.2, 'vegan', 'Rice & Roti'],
  ['Jowar roti (Jolada rotti)', '1 piece', 110, 3.5, 22, 1, 'vegan', 'Rice & Roti'],
  ['Bajra roti', '1 piece', 120, 3.5, 21, 2.5, 'vegan', 'Rice & Roti'],
  ['Chapati / Phulka', '1 piece', 85, 3, 18, 0.5, 'vegan', 'Rice & Roti'],
  ['Ghee chapati', '1 piece', 120, 3, 18, 4, 'veg', 'Rice & Roti'],
  ['Puri', '2 pieces', 230, 4, 26, 12, 'vegan', 'Rice & Roti'],
  ['Butter naan', '1 piece', 310, 8, 46, 10, 'veg', 'Rice & Roti'],
  ['Multigrain roti', '1 piece', 100, 4, 18, 1.5, 'vegan', 'Rice & Roti'],

  ['Toor dal (plain)', '1 bowl (150 ml)', 150, 9, 22, 3, 'vegan', 'Curry & Dal'],
  ['Dal tadka', '1 bowl', 190, 9, 22, 7, 'veg', 'Curry & Dal'],
  ['Moong dal', '1 bowl', 140, 9, 20, 2.5, 'vegan', 'Curry & Dal'],
  ['Dal makhani', '1 bowl', 280, 10, 26, 15, 'veg', 'Curry & Dal'],
  ['Sambar', '1 bowl (200 ml)', 130, 6, 18, 4, 'vegan', 'Curry & Dal'],
  ['Rasam', '1 bowl', 60, 2, 9, 2, 'vegan', 'Curry & Dal'],
  ['Rajma curry', '1 bowl', 210, 10, 28, 6, 'vegan', 'Curry & Dal'],
  ['Chole', '1 bowl', 240, 11, 32, 8, 'vegan', 'Curry & Dal'],
  ['Kadle kalu usli', '1 bowl (120 g)', 190, 10, 27, 5, 'vegan', 'Curry & Dal'],
  ['Palak paneer', '1 bowl', 280, 14, 10, 20, 'veg', 'Curry & Dal'],
  ['Paneer butter masala', '1 bowl', 380, 14, 14, 30, 'veg', 'Curry & Dal'],
  ['Mixed veg curry', '1 bowl', 150, 4, 16, 8, 'vegan', 'Curry & Dal'],
  ['Aloo gobi', '1 bowl', 170, 4, 22, 8, 'vegan', 'Curry & Dal'],
  ['Bhindi fry', '1 bowl', 140, 3, 12, 9, 'vegan', 'Curry & Dal'],
  ['Ennegayi (stuffed brinjal)', '1 bowl', 220, 4, 14, 17, 'vegan', 'Curry & Dal'],
  ['Soppu saaru (greens curry)', '1 bowl', 110, 5, 12, 4, 'vegan', 'Curry & Dal'],
  ['Majjige huli', '1 bowl', 140, 5, 10, 9, 'veg', 'Curry & Dal'],
  ['Chicken curry', '1 bowl (200 g)', 300, 27, 8, 18, 'nonveg', 'Curry & Dal'],
  ['Butter chicken', '1 bowl', 430, 28, 12, 30, 'nonveg', 'Curry & Dal'],
  ['Chicken sukka', '1 plate (150 g)', 280, 30, 6, 15, 'nonveg', 'Curry & Dal'],
  ['Mutton curry', '1 bowl (200 g)', 380, 28, 8, 26, 'nonveg', 'Curry & Dal'],
  ['Fish curry (Mangalore style)', '1 bowl', 260, 24, 8, 15, 'nonveg', 'Curry & Dal'],
  ['Egg curry', '2 eggs + gravy', 260, 14, 10, 18, 'egg', 'Curry & Dal'],
  ['Prawn masala', '1 bowl', 240, 24, 8, 12, 'nonveg', 'Curry & Dal'],
  ['Soya chunks curry', '1 bowl', 220, 22, 16, 7, 'vegan', 'Curry & Dal'],

  ['Boiled egg', '1 large', 78, 6.3, 0.6, 5.3, 'egg', 'Protein'],
  ['Egg whites', '4 whites', 68, 14.4, 1, 0.2, 'egg', 'Protein'],
  ['Masala omelette', '2 eggs', 210, 13, 4, 16, 'egg', 'Protein'],
  ['Egg bhurji', '2 eggs', 230, 13, 5, 18, 'egg', 'Protein'],
  ['Grilled chicken breast', '150 g', 248, 46, 0, 5.4, 'nonveg', 'Protein'],
  ['Tandoori chicken', '2 pieces (200 g)', 320, 40, 6, 15, 'nonveg', 'Protein'],
  ['Chicken tikka', '6 pieces', 290, 36, 6, 13, 'nonveg', 'Protein'],
  ['Grilled fish (Bangda)', '1 fish (150 g)', 260, 30, 2, 14, 'nonveg', 'Protein'],
  ['Fish fry (Anjal)', '2 pieces', 300, 28, 8, 17, 'nonveg', 'Protein'],
  ['Paneer (raw)', '100 g', 265, 18, 3.6, 20, 'veg', 'Protein'],
  ['Paneer bhurji', '1 bowl (150 g)', 320, 20, 8, 23, 'veg', 'Protein'],
  ['Paneer tikka', '6 pieces', 300, 19, 10, 20, 'veg', 'Protein'],
  ['Low-fat paneer', '100 g', 160, 20, 4, 7, 'veg', 'Protein'],
  ['Tofu', '100 g', 145, 15, 3, 8.7, 'vegan', 'Protein'],
  ['Soya chunks (dry)', '50 g', 172, 26, 16, 0.3, 'vegan', 'Protein'],
  ['Hung curd', '150 g', 150, 15, 8, 6, 'veg', 'Protein'],
  ['Curd (dahi)', '1 cup (200 g)', 120, 7, 9, 6, 'veg', 'Protein'],
  ['Greek yogurt', '150 g', 130, 15, 6, 5, 'veg', 'Protein'],
  ['Whey protein', '1 scoop (32 g)', 125, 24, 3, 1.5, 'veg', 'Protein'],
  ['Plant protein', '1 scoop (35 g)', 130, 22, 5, 2.5, 'vegan', 'Protein'],
  ['Toned milk', '1 glass (250 ml)', 145, 8, 12, 7.5, 'veg', 'Drinks'],
  ['Soy milk', '1 glass (250 ml)', 100, 7, 6, 4, 'vegan', 'Drinks'],
  ['Peanut butter', '2 tbsp (32 g)', 190, 8, 6, 16, 'vegan', 'Protein'],
  ['Roasted chana', '50 g', 180, 10, 29, 2.6, 'vegan', 'Snacks'],

  ['Almonds', '10 pieces (14 g)', 82, 3, 3, 7, 'vegan', 'Snacks'],
  ['Walnuts', '5 halves (15 g)', 98, 2.3, 2, 9.8, 'vegan', 'Snacks'],
  ['Roasted peanuts', '30 g', 170, 7.5, 5, 14, 'vegan', 'Snacks'],
  ['Makhana (roasted)', '1 cup (30 g)', 110, 3, 20, 1.5, 'veg', 'Snacks'],
  ['Sprouts chaat', '1 bowl', 160, 10, 24, 3, 'vegan', 'Snacks'],
  ['Samosa', '1 piece', 260, 4, 30, 14, 'vegan', 'Snacks'],
  ['Pani puri', '6 pieces', 200, 4, 32, 7, 'vegan', 'Snacks'],
  ['Pav bhaji', '1 plate', 410, 9, 54, 18, 'veg', 'Snacks'],
  ['Vada pav', '1 piece', 290, 6, 40, 12, 'vegan', 'Snacks'],
  ['Dhokla', '4 pieces', 160, 6, 24, 4, 'veg', 'Snacks'],
  ['Churumuri', '1 plate', 210, 5, 34, 6, 'vegan', 'Snacks'],
  ['Kodubale', '5 pieces', 230, 4, 26, 12, 'veg', 'Snacks'],
  ['Khara mandakki', '1 bowl', 190, 4, 30, 6, 'vegan', 'Snacks'],

  ['Banana', '1 medium', 105, 1.3, 27, 0.4, 'vegan', 'Fruits'],
  ['Apple', '1 medium', 95, 0.5, 25, 0.3, 'vegan', 'Fruits'],
  ['Papaya', '1 cup (150 g)', 60, 0.7, 15, 0.4, 'vegan', 'Fruits'],
  ['Guava', '1 medium', 68, 2.6, 14, 1, 'vegan', 'Fruits'],
  ['Mango (Alphonso)', '1 medium', 150, 1.4, 38, 0.6, 'vegan', 'Fruits'],
  ['Watermelon', '2 cups', 90, 1.8, 22, 0.4, 'vegan', 'Fruits'],
  ['Pomegranate', '1 cup arils', 144, 2.9, 32, 2, 'vegan', 'Fruits'],
  ['Orange', '1 medium', 62, 1.2, 15, 0.2, 'vegan', 'Fruits'],
  ['Chikoo', '1 medium', 94, 0.5, 23, 1.2, 'vegan', 'Fruits'],
  ['Dates', '3 pieces', 70, 0.6, 18, 0.1, 'vegan', 'Fruits'],

  ['Filter coffee', '1 tumbler (150 ml)', 90, 3, 11, 3.5, 'veg', 'Drinks'],
  ['Masala chai', '1 cup', 95, 3, 13, 3.5, 'veg', 'Drinks'],
  ['Black coffee', '1 cup', 5, 0.3, 0, 0, 'vegan', 'Drinks'],
  ['Buttermilk (Majjige)', '1 glass', 40, 2, 3, 1.5, 'veg', 'Drinks'],
  ['Tender coconut water', '1 nut (250 ml)', 48, 1.8, 9, 0.5, 'vegan', 'Drinks'],
  ['Sweet lassi', '1 glass', 220, 7, 34, 6, 'veg', 'Drinks'],
  ['Sugarcane juice', '1 glass', 180, 0, 45, 0, 'vegan', 'Drinks'],
  ['Banana milkshake', '1 glass', 260, 9, 42, 6, 'veg', 'Drinks'],

  ['Dharwad peda', '2 pieces', 180, 4, 26, 7, 'veg', 'Sweets'],
  ['Mysore pak', '1 piece', 190, 2, 16, 13, 'veg', 'Sweets'],
  ['Gulab jamun', '2 pieces', 300, 4, 44, 12, 'veg', 'Sweets'],
  ['Kesari bath', '1 bowl', 320, 3, 48, 13, 'veg', 'Sweets'],
  ['Holige / Obbattu', '1 piece', 290, 6, 48, 8, 'veg', 'Sweets'],
  ['Payasa', '1 bowl', 260, 6, 40, 8, 'veg', 'Sweets'],

  ['Cucumber salad', '1 bowl', 30, 1, 6, 0.2, 'vegan', 'Sides'],
  ['Kosambari', '1 bowl', 110, 6, 16, 2.5, 'vegan', 'Sides'],
  ['Coconut chutney', '2 tbsp', 70, 1, 3, 6, 'vegan', 'Sides'],
  ['Groundnut chutney', '2 tbsp', 90, 3, 3, 7, 'vegan', 'Sides'],
  ['Papad (roasted)', '1 piece', 35, 2.5, 6, 0.3, 'vegan', 'Sides'],
  ['Ghee', '1 tsp', 45, 0, 0, 5, 'veg', 'Sides'],
  ['Raita', '1 bowl', 90, 4, 7, 5, 'veg', 'Sides'],
]

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const FOODS: Food[] = rows.map(([name, serving, kcal, p, c, f, diet, cat]) => ({
  id: slug(name), name, serving, kcal, p, c, f, diet, cat,
}))

export const FOOD_BY_ID = Object.fromEntries(FOODS.map((f) => [f.id, f])) as Record<string, Food>

export function matchesDiet(food: Food, filter: 'all' | Diet): boolean {
  if (filter === 'all') return true
  if (filter === 'vegan') return food.diet === 'vegan'
  if (filter === 'veg') return food.diet === 'vegan' || food.diet === 'veg'
  if (filter === 'egg') return food.diet !== 'nonveg'
  return food.diet === 'nonveg' || food.diet === 'egg'
}
