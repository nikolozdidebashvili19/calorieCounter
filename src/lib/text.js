export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();

export function singular(w) {
  if (w.length < 4 || /(ss|us|oes)$/.test(w)) return w.endsWith('oes') ? w.slice(0, -2) : w;
  if (w.endsWith('ies')) return w === 'cookies' || w === 'smoothies' ? w.slice(0, -1) : `${w.slice(0, -3)}y`;
  if (/(ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  return w.endsWith('s') ? w.slice(0, -1) : w;
}

const FILLER = new Set(['fresh', 'raw', 'chopped', 'diced', 'sliced', 'large', 'small', 'medium', 'ripe', 'organic', 'of', 'the', 'a', 'boneless', 'skinless', 'minced', 'grated', 'plain', 'extra', 'virgin']);
/** Stable key for "same ingredient": lower-case, singular, without preparation words. */
export function ingredientKey(name) {
  const words = norm(name).split(' ').map(singular);
  const kept = words.filter((w) => !FILLER.has(w));
  return (kept.length ? kept : words).join(' ');
}
/** Whole-word containment, so "rice" matches "brown rice" but not "licorice". */
export const containsTerm = (text, term) => ` ${norm(text).split(' ').map(singular).join(' ')} `.includes(` ${norm(term).split(' ').map(singular).join(' ')} `);
