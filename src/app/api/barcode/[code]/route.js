import { HttpError, withUser } from '@/lib/api';
import { allow } from '@/lib/rate-limit';

const FIELDS = 'code,product_name,product_name_en,brands,serving_size,serving_quantity,nutriments,image_front_small_url,allergens_tags';
const BASE = process.env.OFF_BASE_URL || 'https://world.openfoodfacts.org';

export const GET = withUser(async ({ params, userId }) => {
  if (!/^\d{8,14}$/.test(params.code)) throw new HttpError(400, 'A barcode has 8 to 14 digits.');
  if (!(await allow(`barcode:${userId}`, 60, 600))) throw new HttpError(429, 'Too many lookups. Wait a few minutes and try again.');
  let data;
  try {
    const res = await fetch(`${BASE}/api/v2/product/${params.code}.json?fields=${FIELDS}`, { headers: { 'User-Agent': 'IMG-Calorie/0.1 (nutrition diary web app)' }, signal: AbortSignal.timeout(10_000) });
    if (res.status !== 404 && !res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (e) {
    console.error('Open Food Facts', e.message);
    throw new HttpError(502, 'The product database isn’t responding. Try again, or add the food by hand.');
  }
  const p = data.status === 1 ? data.product : null;
  const name = p?.product_name_en || p?.product_name;
  if (!name) throw new HttpError(404, 'This barcode isn’t in the product database yet.', 'no_match');
  const n = p.nutriments ?? {};
  const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 10) / 10);
  const kcal = num(n['energy-kcal_100g']) ?? (num(n['energy-kj_100g']) != null ? Math.round(n['energy-kj_100g'] / 4.184) : null);
  const per100g = { calories: kcal, protein: num(n.proteins_100g), carbohydrates: num(n.carbohydrates_100g), fat: num(n.fat_100g), fiber: num(n.fiber_100g) };
  return {
    code: params.code, name, brand: p.brands ?? '', imageUrl: /^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url ?? '') ? p.image_front_small_url : null,
    servingSize: p.serving_size ?? '', servingGrams: num(p.serving_quantity), per100g,
    // Missing values stay missing: the person fills them in from the label, nobody guesses.
    missing: ['calories', 'protein', 'carbohydrates', 'fat'].filter((k) => per100g[k] == null),
    allergens: (p.allergens_tags ?? []).map((a) => a.replace(/^\w\w:/, '').replace(/-/g, ' ')),
  };
});
