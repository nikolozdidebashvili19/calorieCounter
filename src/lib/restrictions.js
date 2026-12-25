// Deterministic allergy and diet checks. The model is told about restrictions too, but its word is never enough.
import { containsTerm, norm } from './text';

const MEAT = ['chicken', 'beef', 'pork', 'lamb', 'turkey', 'bacon', 'ham', 'sausage', 'steak', 'veal', 'duck', 'meat', 'mince', 'prosciutto', 'salami', 'chorizo', 'pepperoni', 'gelatin', 'lard', 'goose', 'rabbit', 'venison', 'liver', 'meatball', 'pancetta'];
const FISH = ['fish', 'salmon', 'tuna', 'cod', 'trout', 'mackerel', 'sardine', 'anchovy', 'anchovies', 'tilapia', 'haddock', 'halibut', 'sea bass', 'herring', 'worcestershire'];
const SHELLFISH = ['shrimp', 'prawn', 'crab', 'lobster', 'mussel', 'clam', 'oyster', 'scallop', 'squid', 'octopus', 'calamari', 'shellfish', 'seafood', 'crayfish'];
const DAIRY = ['milk', 'cheese', 'yogurt', 'yoghurt', 'butter', 'cream', 'kefir', 'mozzarella', 'feta', 'parmesan', 'cheddar', 'ricotta', 'halloumi', 'ghee', 'whey', 'custard', 'mascarpone', 'brie', 'gouda', 'dairy', 'buttermilk', 'casein', 'paneer', 'creme fraiche', 'gruyere', 'burrata'];
const EGG = ['egg', 'mayonnaise', 'mayo', 'meringue', 'aioli', 'egg white', 'egg yolk'];
const GLUTEN = ['wheat', 'flour', 'bread', 'pasta', 'spaghetti', 'penne', 'macaroni', 'noodle', 'couscous', 'bulgur', 'barley', 'rye', 'semolina', 'tortilla', 'pita', 'breadcrumb', 'panko', 'cracker', 'bagel', 'bun', 'toast', 'seitan', 'soy sauce', 'beer', 'lasagna', 'naan', 'croissant', 'baguette', 'sourdough', 'orzo', 'farro', 'gluten', 'malt', 'ciabatta', 'fettuccine', 'linguine', 'udon', 'ramen', 'wrap', 'pastry', 'teriyaki sauce', 'hoisin sauce'];
const PEANUT = ['peanut', 'groundnut', 'satay'];
const TREE_NUT = ['almond', 'walnut', 'cashew', 'pistachio', 'hazelnut', 'pecan', 'macadamia', 'brazil nut', 'pine nut', 'praline', 'marzipan', 'nutella', 'mixed nut', 'nut', 'pesto', 'granola'];
const SOY = ['soy', 'soya', 'tofu', 'edamame', 'tempeh', 'miso', 'teriyaki', 'tamari', 'hoisin'];
const SESAME = ['sesame', 'tahini', 'hummus', 'halva', 'zaatar'];

const GROUPS = {
  peanuts: PEANUT, peanut: PEANUT, 'tree nuts': TREE_NUT, nuts: [...PEANUT, ...TREE_NUT], nut: [...PEANUT, ...TREE_NUT],
  milk: DAIRY, dairy: DAIRY, lactose: DAIRY, egg: EGG, eggs: EGG, fish: FISH, shellfish: SHELLFISH, seafood: [...FISH, ...SHELLFISH],
  wheat: GLUTEN, gluten: GLUTEN, soy: SOY, soya: SOY, soybeans: SOY, sesame: SESAME, meat: MEAT, 'red meat': ['beef', 'lamb', 'pork', 'veal', 'steak', 'venison'],
};
const DIETS = {
  vegetarian: [...MEAT, ...FISH, ...SHELLFISH],
  vegan: [...MEAT, ...FISH, ...SHELLFISH, ...DAIRY, ...EGG, 'honey'],
  pescatarian: MEAT,
  'gluten-free': GLUTEN,
  'dairy-free': DAIRY,
};
export const DIET_OPTIONS = [['none', 'No restrictions'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'], ['pescatarian', 'Pescatarian'], ['gluten-free', 'Gluten-free'], ['dairy-free', 'Dairy-free']];
export const COMMON_ALLERGIES = ['Peanuts', 'Tree nuts', 'Dairy', 'Eggs', 'Fish', 'Shellfish', 'Wheat', 'Soy', 'Sesame'];

// Remove phrases whose words look like a restricted food but are not one, per group.
const PLANT = 'coconut|almond|oat|soy|soya|rice|cashew|peanut|hazelnut|nut|cocoa|vegan|plant based|dairy free|shea|apple|sunflower|pea|hemp';
const SAFE = new Map([
  [DAIRY, new RegExp(`\\b(${PLANT}) (milk|butter|cream|yogh?urt|cheese|mozzarella|feta|parmesan)s?\\b|\\bbutter ?(bean|lettuce)s?\\b|\\bcream of tartar\\b|\\bbutternut\\b`, 'g')],
  [GLUTEN, /\bgluten free [\p{L}]+( [\p{L}]+)?|\b(corn|rice|almond|coconut|chickpea|buckwheat|tapioca|potato|oat|cassava|gram) (flour|tortilla|noodle|pasta|cracker|bread|wrap)s?\b|\blettuce wraps?\b/gu],
  [MEAT, /\b(vegan|vegetarian|plant based|meat free|soy|veggie|vegetable) (chicken|beef|sausage|bacon|mince|meat|ham|meatball|steak)s?\b|\b(cauliflower|cabbage|mushroom) steaks?\b/g],
  [EGG, /\b(vegan|egg free|plant based) (mayonnaise|mayo|egg|aioli)s?\b/g],
  [TREE_NUT, /\bnut free [\p{L}]+/gu],
]);
const SAFE_BY_TERM = new Map([...SAFE].flatMap(([list, re]) => list.map((t) => [t, re])));

function hits(text, terms) {
  return terms.some((t) => {
    const re = SAFE_BY_TERM.get(t);
    return containsTerm(re ? norm(text).replace(re, ' ') : text, t);
  });
}

/** Returns the restrictions an ingredient list or dish name conflicts with. */
export function conflicts(names, prefs = {}) {
  const found = new Set();
  const rules = [
    ...(prefs.dietaryPreferences ?? []).map((d) => [d, DIETS[norm(d).replace(' ', '-')]]).filter(([, t]) => t),
    ...[...(prefs.allergies ?? []), ...(prefs.avoidFoods ?? [])].filter(Boolean).map((a) => [a, GROUPS[norm(a)] ?? [a]]),
  ];
  for (const name of names) for (const [label, terms] of rules) if (hits(name, terms)) found.add(label);
  return [...found];
}
export const recipeConflicts = (r, prefs) => conflicts([r.englishName, r.name, ...(r.ingredients ?? []).flatMap((i) => [i.name, i.englishName])].filter(Boolean), prefs);
export const isVegetarian = (r) => !recipeConflicts(r, { dietaryPreferences: ['vegetarian'] }).length;
