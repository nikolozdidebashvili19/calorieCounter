import { describe, expect, it } from 'vitest';
import { STARTER_FOODS } from '@/lib/data/starter-foods';
import { ageOn, addDays, isDay, weekStart } from '@/lib/dates';
import { calculateRecipe, groceryCategory, matchFood, searchFoods } from '@/lib/foods';
import { addQuantities, mergeItems, missingIngredients } from '@/lib/grocery';
import { average, dayTotals, macroTargets, maintenanceCalories, minimumGoal, percent, streak } from '@/lib/nutrition';
import { conflicts } from '@/lib/restrictions';

describe('nutrition', () => {
  const item = (calories, protein = 0) => ({ calories, protein, carbohydrates: 0, fat: 0, fiber: 0 });
  it('totals a day by meal', () => {
    const t = dayTotals([{ mealType: 'lunch', items: [item(100.1, 5), item(200.2, 6)] }, { mealType: 'snack', items: [item(50)] }]);
    expect(t.calories).toBe(350.3);
    expect(t.protein).toBe(11);
    expect(t.byMeal).toEqual({ breakfast: 0, lunch: 300.3, dinner: 0, snack: 50 });
  });
  it('matches the hydration example in the spec', () => { expect(percent(1250, 2000)).toBe(62.5); expect(1250 / 250).toBe(5); });
  it('averages only days with data', () => { expect(average([])).toBeNull(); expect(average([2000, 1000])).toBe(1500); });
  it('estimates maintenance for adults only', () => {
    expect(maintenanceCalories({ age: 30, sex: 'male', weightKg: 80, heightCm: 180, activity: 'sedentary' })).toBe(2140);
    for (const age of [17, null]) expect(maintenanceCalories({ age, sex: 'female', weightKg: 55, heightCm: 165, activity: 'light' })).toBeNull();
    expect(minimumGoal(null)).toBe(1800); expect(minimumGoal(17)).toBe(1800); expect(minimumGoal(18)).toBe(1200);
  });
  it('respects custom macro targets', () => expect(macroTargets({ calorieGoal: 2000, macroGoals: { protein: 120 } })).toEqual({ protein: 120, carbohydrates: 250, fat: 67, fiber: 28 }));
  it('keeps a streak alive while today is open', () => {
    expect(streak(['2026-03-01', '2026-02-28'], '2026-03-02', addDays)).toBe(2);
    expect(streak(['2026-02-28'], '2026-03-02', addDays)).toBe(0);
  });
});

describe('dates', () => {
  it('handles weeks, validity and age', () => {
    expect(weekStart('2026-12-27')).toBe('2026-12-21'); expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(isDay('2026-02-30')).toBe(false); expect(isDay('2028-02-29')).toBe(true);
    expect(ageOn('2008-12-24', new Date('2026-12-23T12:00Z'))).toBe(17); expect(ageOn('2008-12-23', new Date('2026-12-23T12:00Z'))).toBe(18);
  });
});

describe('food table', () => {
  it('has energy consistent with its macros', () => {
    // Spices, vinegar and acidic fruit legitimately deviate from 4/4/9, so fiber is counted at 0-4 kcal/g with slack.
    const off = STARTER_FOODS.filter((f) => {
      const hi = 4 * f.protein + 4 * f.carbohydrates + 9 * f.fat; const lo = hi - 4 * f.fiber;
      return f.name !== 'Vinegar' && (f.calories > hi * 1.12 + 8 || f.calories < lo * 0.82 - 8); // vinegar's energy is acetic acid
    }).map((f) => `${f.name} ${f.calories}`);
    expect(off).toEqual([]);
  });
  it.each([['chicken breast', 'Chicken breast, raw'], ['Eggs', 'Egg'], ['rice', 'White rice, uncooked'], ['Tomatoes', 'Tomato'], ['fresh spinach', 'Spinach'], ['extra virgin olive oil', 'Olive oil'], ['garlic cloves', 'Garlic'], ['potatoes', 'Potato'], ['Cherry tomatoes', 'Tomato'], ['bread', 'White bread'], ['strawberries', 'Strawberries'], ['lentils', 'Lentils, cooked']])('matches %s', (q, name) => expect(matchFood(q)?.name).toBe(name));
  it('does not guess unknown ingredients', () => expect(matchFood('dragon fruit syrup')).toBeNull());
  it('searches by prefix', () => { expect(searchFoods('chick')[0].name).toMatch(/^Chick/); expect(searchFoods('zzz')).toEqual([]); });
  it('categorises groceries', () => {
    expect(['Tomatoes', 'Bananas', 'Pork ribs', 'Goat cheese', 'Sourdough bread', 'Coconut milk', 'Batteries'].map(groceryCategory)).toEqual(['Vegetables', 'Fruits', 'Meat and fish', 'Dairy', 'Grains', 'Other', 'Other']);
  });
  it('calculates recipes and reports gaps', () => {
    const r = calculateRecipe([{ name: 'Chicken breast', grams: 300 }, { name: 'White rice, cooked', grams: 400 }, { name: 'Mystery', grams: 100 }, { name: 'Label', grams: 50, per100g: { calories: 200, protein: 0, carbohydrates: 50, fat: 0, fiber: 0 } }], 2);
    expect(r.total.calories).toBe(980); expect(r.perServing.calories).toBe(490);
    expect(r.unmatched).toEqual(['Mystery']); expect(r.estimated).toEqual(['Label']);
  });
});

describe('restrictions', () => {
  const allergic = (a) => ({ allergies: [a] });
  it.each([
    ['Tree nuts', 'Walnuts', true], ['Tree nuts', 'Coconut milk', false], ['Tree nuts', 'Nutmeg', false], ['Tree nuts', 'Almond milk', true],
    ['Peanuts', 'Peanut butter', true], ['Dairy', 'Peanut butter', false], ['Dairy', 'Butter', true], ['Dairy', 'Coconut cream', false], ['Dairy', 'Butternut squash', false],
    ['Dairy', 'Coconut milk and cheddar', true], ['Eggs', 'Eggplant', false], ['Eggs', 'Eggs', true], ['Wheat', 'Buckwheat', false], ['Wheat', 'Spaghetti', true], ['Wheat', 'Rice noodles', false],
    ['Wheat', 'Soy sauce', true], ['Fish', 'Anchovies', true], ['Shellfish', 'Prawns', true], ['Kiwi', 'Kiwis', true], ['Soy', 'Tofu', true], ['Sesame', 'Hummus', true],
  ])('%s vs %s → %s', (a, food, bad) => expect(conflicts([food], allergic(a)).length > 0).toBe(bad));
  it('checks diets', () => {
    expect(conflicts(['Chicken'], { dietaryPreferences: ['vegetarian'] })).toEqual(['vegetarian']);
    expect(conflicts(['Honey'], { dietaryPreferences: ['vegan'] })).toEqual(['vegan']);
    expect(conflicts(['Salmon'], { dietaryPreferences: ['pescatarian'] })).toEqual([]);
    expect(conflicts(['Vegan sausage', 'Oat milk'], { dietaryPreferences: ['vegan'] })).toEqual([]);
  });
});

describe('groceries', () => {
  it('adds quantities', () => {
    expect(addQuantities('200 g', '0.3 kg')).toBe('500 g'); expect(addQuantities('800 g', '400g')).toBe('1.2 kg');
    expect(addQuantities('2', '3')).toBe('5'); expect(addQuantities('1 clove', '2 cloves')).toBe('3 cloves'); expect(addQuantities('200 g', '2 cups')).toBe('200 g + 2 cups'); expect(addQuantities('', '1 l')).toBe('1 l');
  });
  it('merges duplicates and ignores a repeated source', () => {
    const list = [];
    const plan = [{ name: 'Tomatoes', quantity: '200 g', source: 'm1' }, { name: 'tomato', quantity: '100 g', source: 'm2' }];
    mergeItems(list, plan, groceryCategory); mergeItems(list, plan, groceryCategory);
    expect(list).toHaveLength(1); expect(list[0].quantity).toBe('300 g');
  });
  it('restarts a purchased item with only the new need', () => {
    const list = [{ name: 'Milk', quantity: '1 l', purchased: true, sources: [] }];
    mergeItems(list, [{ name: 'milk', quantity: '500 ml' }], groceryCategory);
    expect(list[0]).toMatchObject({ quantity: '500 ml', purchased: false });
  });
  it('finds missing ingredients', () => expect(missingIngredients([{ name: 'Eggs' }, { name: 'Salt' }, { name: 'Basil' }], ['egg']).map((i) => i.name)).toEqual(['Basil']));
});

describe('schemas sent to Gemini', () => {
  it('say limits in words, because Gemini rejects them as constraints', async () => {
    const schemas = await import('../src/lib/ai/schemas.js');
    const { forGemini } = schemas;
    const { z } = await import('zod');
    for (const s of Object.values(schemas).filter((x) => x instanceof z.ZodObject)) {
      expect(JSON.stringify(forGemini(z.toJSONSchema(s, { io: 'input' })))).not.toMatch(/"(maxItems|maxLength|minLength|minimum|maximum|additionalProperties)":/);
    }
    const menu = forGemini(z.toJSONSchema(schemas.menuAnalysis, { io: 'input' })).properties.restaurantItems;
    expect(menu.description).toContain('at most 40 items');
    expect(menu.items.properties.description.type).toBe('string');
  });
});
