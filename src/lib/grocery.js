import { ingredientKey, norm } from './text';

export const CATEGORIES = ['Vegetables', 'Fruits', 'Meat and fish', 'Dairy', 'Grains', 'Other'];
const UNITS = { g: ['g', 1], gram: ['g', 1], grams: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000], liter: ['ml', 1000], litre: ['ml', 1000] };

function parse(q) {
  const m = String(q ?? '').trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  const u = m[2].trim().toLowerCase();
  const [unit, f] = UNITS[u] ?? [u.replace(/s$/, ''), 1];
  return { n: n * f, unit, label: UNITS[u] ? unit : m[2].trim() };
}
const show = ({ n, unit, label }) => {
  const v = Math.round(n * 100) / 100;
  if (unit === 'g' && v >= 1000) return `${Math.round(v / 10) / 100} kg`;
  if (unit === 'ml' && v >= 1000) return `${Math.round(v / 10) / 100} l`;
  return `${v}${label ? ` ${label}` : ''}`;
};
/** "200 g" + "0.3 kg" → "500 g"; amounts in different units are kept side by side. */
export function addQuantities(a, b) {
  if (!a || !b) return a || b || '';
  const parts = a.split(' + ');
  const y = parse(b);
  for (let i = 0; i < parts.length; i++) {
    const x = parse(parts[i]);
    if (x && y && x.unit === y.unit) { parts[i] = show({ ...y, n: x.n + y.n, label: y.n > 1 ? y.label : x.label }); return parts.join(' + '); }
  }
  return norm(a) === norm(b) ? a : [...parts, b].join(' + ');
}

/** Adds needs to a list in place. A `source` that was already added is skipped, so adding a plan twice is harmless. */
export function mergeItems(list, additions, categorise) {
  for (const add of additions) {
    const key = ingredientKey(add.name);
    const sources = add.source ? [add.source] : [];
    const found = list.find((i) => ingredientKey(i.name) === key);
    if (!found) { list.push({ name: add.name, quantity: add.quantity ?? '', category: add.category ?? categorise(add.englishName || add.name), purchased: false, sources }); continue; }
    if (add.source && found.sources?.includes(add.source)) continue;
    found.quantity = found.purchased ? add.quantity ?? '' : addQuantities(found.quantity, add.quantity);
    found.purchased = false;
    found.sources = [...(found.sources ?? []), ...sources];
  }
  return list;
}

/** Pantry basics nobody needs on a list. */
const STAPLES = new Set(['water', 'salt', 'black pepper', 'salt and pepper', 'ice']);
export function missingIngredients(ingredients, available) {
  const have = new Set(available.map(ingredientKey));
  return ingredients.filter((i) => {
    const keys = [i.name, i.englishName].filter(Boolean).map(ingredientKey);
    return !keys.some((k) => have.has(k) || STAPLES.has(k));
  });
}
