// Builds src/lib/data/foods.json from USDA FoodData Central (SR Legacy, public domain). Values are per 100 g.
// Usage: FDC_API_KEY=... npm run data:foods
// Resumable: each query is cached, so with the rate-limited DEMO_KEY you can simply run it again later.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KEY = process.env.FDC_API_KEY || 'DEMO_KEY';
const CACHE = join(tmpdir(), 'img-calorie-fdc');
mkdirSync(CACHE, { recursive: true });
// Words in one query are OR-matched, so one request covers many foods.
const QUERIES = {
  veg1: 'tomatoes onions garlic carrots potatoes broccoli spinach lettuce cucumber peppers zucchini mushrooms raw',
  veg2: 'cabbage cauliflower kale celery eggplant asparagus beets corn peas sweet potato pumpkin leeks radishes raw',
  fruit: 'apples bananas oranges strawberries blueberries grapes lemon lime avocados mango pineapple peaches pears raw',
  dairy: 'egg whole raw milk yogurt greek cheese cheddar mozzarella feta parmesan cottage butter cream',
  meat: 'chicken breast thigh turkey beef ground steak pork loin bacon ham lamb raw meat only',
  fish: 'salmon tuna cod shrimp tilapia trout sardines mackerel crab mussels fish raw',
  grains: 'rice white brown pasta spaghetti oats quinoa couscous flour wheat bread tortillas cornmeal bulgur noodles',
  legumes: 'beans black kidney chickpeas lentils tofu soy hummus peanut butter peanuts green snap',
  nuts: 'almonds walnuts cashews pistachios hazelnuts seeds chia flaxseed sunflower sesame tahini pumpkin nuts coconut',
  pantry: 'oil olive canola sunflower sugar honey salt vinegar soy sauce mayonnaise mustard ketchup salsa tomato paste',
  herbs: 'spices basil parsley cilantro oregano cumin paprika cinnamon pepper black ginger turmeric thyme dill',
  misc: 'chocolate dark cocoa jam maple syrup coffee tea juice broth stock sausage olives pickles cream sour raisins dates',
};
const ID = { calories: 1008, protein: 1003, carbohydrates: 1005, fat: 1004, fiber: 1079 };
const r1 = (n) => Math.round((n ?? 0) * 10) / 10;
let missing = 0;

await Promise.all(Object.entries(QUERIES).map(async ([name, query]) => {
  const file = join(CACHE, `${name}.json`);
  if (existsSync(file)) return;
  const res = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(50_000),
    body: JSON.stringify({ query, dataType: ['SR Legacy'], pageSize: 200, pageNumber: 1 }),
  }).catch((e) => ({ ok: false, status: e.message, headers: new Headers() }));
  if (!res.ok) { missing++; console.error(name, 'failed', res.status, 'retry-after', res.headers.get('retry-after'), 'limit', res.headers.get('x-ratelimit-limit')); return; }
  const { foods } = await res.json();
  const rows = foods.flatMap((f) => {
    const get = (id) => f.foodNutrients.find((n) => n.nutrientId === id)?.value;
    if (get(ID.calories) == null || /babyfood|infant/i.test(f.description)) return [];
    return [[f.fdcId, f.description, f.foodCategory, ...Object.values(ID).map((id) => r1(get(id)))]];
  });
  writeFileSync(file, JSON.stringify(rows));
  console.log(name, rows.length);
}));

if (missing) { console.error(`${missing} queries still missing. Run again after the rate limit resets.`); process.exit(1); }
const all = new Map(Object.keys(QUERIES).flatMap((n) => JSON.parse(readFileSync(join(CACHE, `${n}.json`), 'utf8'))).map((r) => [r[0], r]));
const rows = [...all.values()].sort((a, b) => a[1].localeCompare(b[1]));
writeFileSync(new URL('../src/lib/data/foods.json', import.meta.url), '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`Wrote ${rows.length} foods`);
