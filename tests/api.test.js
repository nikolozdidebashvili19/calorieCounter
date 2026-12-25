// Runs the built app against a real MongoDB, with local stand-ins for Gemini and Open Food Facts.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PORT = 3457; const BASE = `http://localhost:${PORT}`;
const DAY = '2026-12-23'; const WEEK = '2026-12-21';
let db; let app; let fake; let log = '';
const ai = { queue: [], prompts: [] };

function client() {
  const jar = new Map();
  const call = async (method, path, data, headers = {}) => {
    const form = data instanceof FormData || data instanceof URLSearchParams;
    const res = await fetch(BASE + path, { method, redirect: 'manual', headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(data && !form && { 'content-type': 'application/json' }), ...headers }, body: data ? (form ? data : JSON.stringify(data)) : undefined });
    for (const c of res.headers.getSetCookie()) { const [k, ...v] = c.split(';')[0].split('='); jar.set(k, v.join('=')); }
    const type = res.headers.get('content-type') ?? '';
    return { status: res.status, headers: res.headers, data: type.includes('json') ? await res.json() : type.startsWith('image') ? Buffer.from(await res.arrayBuffer()) : await res.text() };
  };
  return { call, get: (p) => call('GET', p), post: (p, d) => call('POST', p, d), patch: (p, d) => call('PATCH', p, d), put: (p, d) => call('PUT', p, d), del: (p) => call('DELETE', p) };
}
async function account(email, { dob = '1990-05-05', preferences = {} } = {}) {
  const c = client();
  expect((await c.post('/api/register', { name: 'Test', email, password: 'correct-horse', consent: true })).status).toBe(201);
  const { csrfToken } = (await c.get('/api/auth/csrf')).data;
  await c.call('POST', '/api/auth/callback/credentials', new URLSearchParams({ csrfToken, email, password: 'correct-horse' }));
  const me = await c.patch('/api/me', { dateOfBirth: dob, onboarded: true, preferences });
  expect(me.status, JSON.stringify(me.data)).toBe(200);
  return c;
}
const JPEG = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex');
const photo = (bytes = JPEG) => { const f = new FormData(); f.set('image', new Blob([bytes], { type: 'image/jpeg' }), 'x.jpg'); return f; };
const egg = { name: 'Egg', quantityGrams: 100, calories: 143, protein: 12.6, carbohydrates: 0.7, fat: 9.5, fiber: 0 };
const meal = (over = {}) => ({ day: DAY, mealType: 'lunch', mealName: 'Eggs', items: [egg], ...over });
const ing = (name, grams, over) => ({ name, englishName: name, grams, quantity: `${grams} g`, per100g: { calories: 1, protein: 1, carbohydrates: 1, fat: 1, fiber: 1 }, ...over });
const recipe = (name, mealType, ingredients, over) => ({ name, englishName: name, mealType, difficulty: 'Easy', preparationMinutes: 20, servings: 2, ingredients, instructions: ['Cook it.'], ...over });

beforeAll(async () => {
  if (!existsSync('.next/BUILD_ID')) throw new Error('Run `npm run build` first');
  fake = createServer((req, res) => {
    let raw = ''; req.on('data', (d) => (raw += d)); req.on('end', () => {
      res.setHeader('content-type', 'application/json');
      if (req.url.startsWith('/api/v2/product/')) {
        if (req.url.includes('12345678')) return res.end(JSON.stringify({ status: 1, product: { product_name: 'Oat bar', brands: 'Test', serving_quantity: '40', nutriments: { 'energy-kcal_100g': 400, proteins_100g: 8, carbohydrates_100g: 60 } } }));
        res.statusCode = 404; return res.end(JSON.stringify({ status: 0 }));
      }
      const body = JSON.parse(raw); ai.prompts.push({ url: req.url, body, text: body.contents[0].parts.map((p) => p.text ?? '').join('') });
      const next = ai.queue.shift(); const answer = typeof next === 'function' ? next(ai.prompts.at(-1)) : next;
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: typeof answer === 'string' ? answer : JSON.stringify(answer) }] }, finishReason: 'STOP' }] }));
    });
  });
  await Promise.all([new Promise((r) => fake.listen(3458, r)), MongoMemoryServer.create().then((d) => { db = d; })]);
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env: { ...process.env, MONGODB_URI: db.getUri('test'), AUTH_SECRET: 'test-only-secret', AUTH_URL: BASE, GEMINI_API_KEY: 'fake', GEMINI_BASE_URL: 'http://localhost:3458', OFF_BASE_URL: 'http://localhost:3458', CLOUDINARY_CLOUD_NAME: '' } });
  app.stdout.on('data', (d) => (log += d)); app.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) { if (await fetch(`${BASE}/login`).then((r) => r.ok, () => false)) return; await new Promise((r) => setTimeout(r, 200)); }
  throw new Error(`App did not start:\n${log}`);
}, 60_000);
afterAll(async () => { app?.kill(); fake?.close(); await db?.stop(); });

describe.concurrent('app', () => {
  it('protects routes and validates sign-in', async ({ expect }) => {
    const c = client();
    for (const p of ['/api/me', '/api/diary', '/api/grocery', '/api/images/64b000000000000000000000']) expect((await c.get(p)).status).toBe(401);
    expect((await c.get('/home')).headers.get('location')).toContain('/login');
    expect((await c.post('/api/register', { name: 'A', email: 'nope', password: 'x', consent: true })).status).toBe(400);
    expect((await c.post('/api/register', { name: 'A', email: 'a@b.co', password: 'long-enough' })).status).toBe(400);
    await account('dup@test.dev');
    expect((await c.post('/api/register', { name: 'A', email: 'DUP@test.dev', password: 'correct-horse', consent: true })).status).toBe(409);
  });

  it('logs, edits, duplicates and deletes meals with correct totals', async ({ expect }) => {
    const c = await account('diary@test.dev', { preferences: { calorieGoal: 2000 } });
    const a = (await c.post('/api/diary', meal())).data;
    await c.post('/api/diary', meal({ mealType: 'dinner', items: [egg, egg] }));
    let d = (await c.get(`/api/dashboard?day=${DAY}`)).data;
    expect(d.totals.calories).toBe(429); expect(d.totals.byMeal.dinner).toBe(286); expect(d.user.macroTargets.protein).toBe(100);
    await c.patch(`/api/diary/${a._id}`, { mealName: 'Two eggs', items: [{ ...egg, calories: 200 }] });
    expect((await c.post(`/api/diary/${a._id}`, { day: '2026-12-24' })).status).toBe(201);
    expect((await c.get('/api/diary?day=2026-12-24')).data).toMatchObject({ totals: { calories: 200 } });
    await c.del(`/api/diary/${a._id}`);
    d = (await c.get(`/api/history?from=${WEEK}&to=2026-12-27`)).data;
    expect(d.days.map((x) => x.calories)).toEqual([0, 0, 286, 200, 0, 0, 0]); expect(d.averageCalories).toBe(243);
    expect((await c.post('/api/diary', meal({ items: [{ ...egg, calories: -5 }] }))).status).toBe(400);
  });

  it('keeps people’s data apart, including photos', async ({ expect }) => {
    const [a, b] = await Promise.all([account('one@test.dev'), account('two@test.dev')]);
    const { url } = (await a.post('/api/images', photo())).data;
    const e = (await a.post('/api/diary', meal({ imageUrl: url }))).data;
    const r = (await a.post('/api/recipes', { name: 'Mine', servings: 1, ingredients: [{ name: 'Egg', grams: 100 }] })).data;
    expect((await a.get(url)).data.equals(JPEG)).toBe(true);
    for (const res of [await b.get(url), await b.patch(`/api/diary/${e._id}`, { mealName: 'x' }), await b.del(`/api/diary/${e._id}`), await b.get(`/api/recipes/${r._id}`), await b.post('/api/plan', { day: DAY, mealType: 'lunch', recipeId: r._id })]) expect(res.status).toBe(404);
    expect((await b.get(`/api/diary?day=${DAY}`)).data.entries).toEqual([]);
    expect((await a.post('/api/images', photo(Buffer.from('<svg onload=alert(1)>')))).status).toBe(415);
    const copy = (await a.post(`/api/diary/${e._id}`, { day: DAY })).data;
    await a.del(`/api/diary/${e._id}`); expect((await a.get(url)).status).toBe(200);
    await a.del(`/api/diary/${copy._id}`); expect((await a.get(url)).status).toBe(404);
  });

  it('keeps calorie goals safe by age', async ({ expect }) => {
    const [teen, adult] = await Promise.all([account('teen@test.dev', { dob: '2011-06-01' }), account('adult@test.dev')]);
    expect((await teen.patch('/api/me', { preferences: { calorieGoal: 1300 } })).status).toBe(400);
    const body = { sex: 'female', weightKg: 60, heightCm: 165, activity: 'light' };
    expect((await teen.post('/api/energy', body)).status).toBe(403); expect((await adult.post('/api/energy', body)).data.calories).toBeGreaterThan(1500);
    expect((await adult.patch('/api/me', { preferences: { calorieGoal: 1300 } })).data.preferences.calorieGoal).toBe(1300);
    expect((await adult.patch('/api/me', { dateOfBirth: '2011-06-01' })).data.preferences.calorieGoal).toBeNull();
    expect((await adult.patch('/api/me', { dateOfBirth: '2020-06-01' })).status).toBe(400);
  });

  it('tracks water with undo, habits, weight and activity', async ({ expect }) => {
    const c = await account('water@test.dev');
    for (const ml of [250, 500, 500]) await c.post('/api/water', { day: DAY, amountMl: ml });
    const w = (await c.get(`/api/dashboard?day=${DAY}`)).data.water; expect(w.totalMl).toBe(1250);
    await c.del(`/api/water/${w.entries.at(-1)._id}`); expect((await c.get(`/api/dashboard?day=${DAY}`)).data.water.totalMl).toBe(750);
    for (const day of ['2026-12-22', DAY]) await c.post('/api/habits', { action: 'check', id: 'walk', day, completed: true });
    const made = (await c.post('/api/habits', { action: 'create', name: 'Read', day: DAY })).data.habits.at(-1);
    let h = (await c.get(`/api/habits?day=${DAY}`)).data.habits;
    expect(h.find((x) => x.id === 'walk')).toMatchObject({ done: true, streak: 2 });
    h = (await c.post('/api/habits', { action: 'remove', id: made.id, day: DAY })).data.habits; expect(h).toHaveLength(7);
    const x = (await c.post('/api/weight', { day: DAY, weightKg: 70 })).data; expect((await c.patch(`/api/weight/${x._id}`, { weightKg: 71 })).data.weightKg).toBe(71);
    expect((await c.post('/api/activity', { day: DAY, activityType: 'walking', durationMinutes: 30 })).status).toBe(201);
    const s = (await c.get(`/api/insights?week=${DAY}&today=${DAY}`)).data; expect(s.hydration).toEqual({ daysTracked: 1, daysReached: 0 }); expect(s.averageCalories).toBeNull();
  });

  it('plans meals without counting them until eaten, and shops for what is missing', async ({ expect }) => {
    const c = await account('plan@test.dev');
    const r = (await c.post('/api/recipes', { name: 'Omelette', servings: 2, ingredients: [{ name: 'Eggs', grams: 200 }, { name: 'Tomatoes', grams: 100 }] })).data;
    expect(r.nutritionPerServing.calories).toBe(152);
    for (const mealType of ['breakfast', 'dinner']) await c.post('/api/plan', { day: DAY, mealType, recipeId: r._id });
    await c.put('/api/fridge', { ingredients: [{ name: 'Egg', confirmed: true }, { name: 'Tomato', confirmed: false }] });
    expect((await c.get(`/api/recipes/${r._id}`)).data.missing.map((i) => i.name)).toEqual(['Tomatoes']);
    for (let i = 0; i < 2; i++) { const g = (await c.post('/api/grocery/lists', { action: 'from-plan', week: WEEK })).data; expect(g.items.map((x) => [x.name, x.quantity, x.category])).toEqual([['Tomatoes', '200 g', 'Vegetables']]); }
    let { meals } = (await c.get(`/api/plan?week=${DAY}`)).data;
    const b = meals.find((m) => m.mealType === 'breakfast');
    await c.patch(`/api/plan/meals/${b._id}`, { mealType: 'dinner' });
    meals = (await c.get(`/api/plan?week=${DAY}`)).data.meals; expect(meals.map((m) => m.mealType).sort()).toEqual(['breakfast', 'dinner']); expect(meals.find((m) => m._id === b._id).mealType).toBe('dinner');
    expect((await c.get(`/api/diary?day=${DAY}`)).data.totals.calories).toBe(0);
    const taps = await Promise.all([1, 2].map(() => c.post(`/api/plan/meals/${b._id}`, { day: DAY })));
    expect(taps.map((t) => t.status).sort()).toEqual([201, 409]);
    const diary = (await c.get(`/api/diary?day=${DAY}`)).data; expect(diary.totals.calories).toBe(152);
    await c.del(`/api/diary/${diary.entries[0]._id}`); expect((await c.get(`/api/plan?week=${DAY}`)).data.meals.find((m) => m._id === b._id).status).toBe('prepared');
    await c.post('/api/grocery/lists', { action: 'finish' });
    const g = (await c.get('/api/grocery')).data; expect(g.list.items).toEqual([]);
    expect((await c.post('/api/grocery/lists', { action: 'reuse', id: g.previous[0]._id })).data.items).toHaveLength(1);
  });

  it('looks up barcodes and never invents a product', async ({ expect }) => {
    const c = await account('bar@test.dev');
    const p = (await c.get('/api/barcode/12345678')).data; expect(p).toMatchObject({ name: 'Oat bar', servingGrams: 40, missing: ['fat'], per100g: { calories: 400, fat: null } });
    expect((await c.get('/api/barcode/99999999')).data.code).toBe('no_match'); expect((await c.get('/api/barcode/abc')).status).toBe(400);
  });

  it('deletes data and accounts completely', async ({ expect }) => {
    const c = await account('gone@test.dev');
    await c.post('/api/diary', meal()); await c.post('/api/water', { day: DAY, amountMl: 250 });
    await c.del('/api/me?scope=data'); const d = (await c.get(`/api/dashboard?day=${DAY}`)).data; expect(d.entries).toEqual([]); expect(d.water.totalMl).toBe(0);
    expect((await c.del('/api/me?scope=account')).status).toBe(200); expect((await c.get('/api/me')).status).toBe(401);
  });

  it('limits repeated sign-in attempts', async ({ expect }) => {
    await account('brute@test.dev'); const c = client(); let last;
    for (let i = 0; i < 10; i++) { const { csrfToken } = (await c.get('/api/auth/csrf')).data; last = await c.call('POST', '/api/auth/callback/credentials', new URLSearchParams({ csrfToken, email: 'brute@test.dev', password: 'wrong' })); }
    expect(last.headers.get('location')).toContain('rate_limited'); expect((await c.get('/api/auth/session')).data).toBeNull();
  });
});

// The stand-in answers from one queue, so these run in order.
describe('AI features', () => {
  let c;
  const item = { name: 'Egg', englishName: 'egg', quantityGrams: 100, calories: 143, protein: 12, carbohydrates: 1, fat: 9, fiber: 0, confidence: 0.9 };
  beforeAll(async () => { c = await account('ai@test.dev', { preferences: { allergies: ['Peanuts'], dietaryPreferences: ['vegetarian'] } }); });

  it('analyses food without saving it, and retries a malformed answer', async () => {
    ai.queue = ['not json', { isFood: true, mealName: 'Satay', items: [item, { ...item, name: 'Sauce', englishName: 'peanut sauce', confidence: 0.4 }] }];
    const r = await c.post('/api/ai/food', photo());
    expect(r.data).toMatchObject({ needsConfirmation: true, conflicts: ['Peanuts'] });
    expect((await c.get(`/api/diary?day=${DAY}`)).data.entries).toEqual([]);
    const sent = ai.prompts.at(-1); expect(sent.url).toContain('gemini-3.5-flash-lite'); expect(sent.body.contents[0].parts[0].inlineData.mimeType).toBe('image/jpeg'); expect(sent.body.generationConfig.responseJsonSchema.type).toBe('object');
  });
  it('reports failures plainly', async () => {
    ai.queue = [{ isFood: false, mealName: '', items: [] }]; expect((await c.post('/api/ai/food', photo())).data.code).toBe('no_food');
    ai.queue = ['{}', '{}']; expect((await c.post('/api/ai/food', photo())).data.code).toBe('ai_invalid');
  });
  it('drops unsafe recipes and enforces filters on fridge ideas', async () => {
    expect((await c.post('/api/ai/recipes', {})).status).toBe(400);
    await c.put('/api/fridge', { ingredients: [{ name: 'Eggs', confirmed: true }] });
    const all = { recipes: [recipe('Omelette', 'lunch', [ing('eggs', 200)]), recipe('Peanut noodles', 'lunch', [ing('peanut butter', 50)]), recipe('Chicken', 'lunch', [ing('chicken breast', 200)]), recipe('Slow eggs', 'lunch', [ing('eggs', 200)], { preparationMinutes: 50 }), recipe('Egg salad', 'lunch', [ing('eggs', 200), ing('tomatoes', 100)])] };
    ai.queue = [all]; const r = (await c.post('/api/ai/recipes', { filters: ['under-30'] })).data;
    expect(r.removed).toBe(2); expect(r.recipes.map((x) => x.name)).toEqual(['Omelette', 'Egg salad']); expect(r.recipes[1].missing.map((i) => i.name)).toEqual(['tomatoes']);
    expect(r.recipes[0].nutritionPerServing.calories).toBe(143); // from the food table, not the model's per100g
    ai.queue = [all]; expect((await c.post('/api/ai/recipes', { filters: ['available-only', 'under-30'] })).data.recipes.map((x) => x.name)).toEqual(['Omelette']);
  });
  it('creates a week, then replaces one unsafe slot with a second attempt', async () => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-12-${21 + i}`);
    ai.queue = [{ days: days.map((day) => ({ day, meals: [{ mealType: 'lunch', dish: 'Eggs' }] })) }, ...days.map(() => ({ recipes: [recipe('Eggs', 'lunch', [ing('eggs', 200)])] }))];
    const p = await c.post('/api/ai/plan', { week: WEEK, mealTypes: ['lunch'] }); expect(p.status, JSON.stringify(p.data)).toBe(200); expect(p.data.meals).toHaveLength(7); expect(p.data.missed).toBe(0);
    ai.queue = [{ recipes: [recipe('Beef', 'lunch', [ing('beef', 200)])] }, { recipes: [recipe('Tofu bowl', 'lunch', [ing('tofu', 200)])] }];
    const q = (await c.post('/api/ai/plan', { week: WEEK, day: DAY, mealTypes: ['lunch'] })).data; expect(q.meals).toHaveLength(7); expect(q.meals.find((m) => m.day === DAY).recipe.name).toBe('Tofu bowl');
    expect((await c.get('/api/recipes')).data).toEqual([]);
  });
  it('gives the assistant real totals and blocks unsafe suggestions', async () => {
    await c.post('/api/diary', meal());
    const bad = { reply: 'Try peanut toast', containsEstimates: false, mentionedDishes: [{ englishName: 'peanut toast', ingredients: ['peanut butter', 'bread'] }], followUps: [] };
    ai.queue = [bad, { ...bad, reply: 'Try eggs', mentionedDishes: [{ englishName: 'eggs', ingredients: ['egg'] }] }];
    const ask = () => c.post('/api/ai/chat', { day: DAY, messages: [{ role: 'user', text: 'Breakfast?' }] });
    expect((await ask()).data.reply).toBe('Try eggs'); expect(ai.prompts.at(-1).text).toContain('"calories":143');
    ai.queue = [bad, bad]; expect((await ask()).data.reply).toContain('Peanuts');
  });
  it('reads menus, fridges, recipe help and summaries', async () => {
    ai.queue = [{ kind: 'menu', restaurantItems: [{ name: 'Pad thai', description: '', portionGrams: 400, calories: 700, protein: 20, carbohydrates: 90, fat: 25, fiber: 4, confidence: 0.6, ingredients: ['rice noodles', 'peanuts'] }] }];
    expect((await c.post('/api/ai/restaurant', photo())).data.items[0].conflicts).toEqual(['Peanuts']);
    ai.queue = [{ ingredients: [{ name: 'Milk', englishName: 'milk', quantity: '', confidence: 0.4 }, { name: 'milk', englishName: 'Milk', quantity: '1', confidence: 0.9 }] }];
    expect((await c.post('/api/ai/fridge', photo())).data.ingredients).toHaveLength(1);
    ai.queue = [{ ingredients: [{ name: 'Rice', englishName: 'rice', grams: 100 }], instructions: ['Boil.'] }]; expect((await c.post('/api/ai/recipe-help', { name: 'Rice', servings: 1, ingredients: [] })).data.instructions).toEqual(['Boil.']);
    ai.queue = [{ summary: 'You logged one meal.' }]; expect((await c.post('/api/ai/summary', { week: WEEK, today: DAY })).data.summary).toBe('You logged one meal.');
  });
});
