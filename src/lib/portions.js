/** Everyday portions, so nobody has to weigh food: [pattern, one, many, grams]. Typical sizes, rounded. */
const PORTIONS = [
  [/sardine/i, 'piece', 'pieces', 60],
  [/egg white/i, 'egg white', 'egg whites', 33], [/eggplant|aubergine/i, 'handful', 'handfuls', 80], [/noodle|pasta|spaghetti/i, 'plate', 'plates', 180, 75], [/egg/i, 'egg', 'eggs', 50],
  [/juice|milk|kefir|^water$|coffee|broth/i, 'glass', 'glasses', 200], [/bread|toast/i, 'slice', 'slices', 35], [/tortilla|pita/i, 'piece', 'pieces', 60],
  [/\b(oil|butter)\b(?!.*sardine)|tahini|mayonnaise|mustard|ketchup|sauce|vinegar|honey|syrup|jam|sugar|paste/i, 'spoon', 'spoons', 12], [/hummus|sour cream|cream cheese|heavy cream/i, 'spoon', 'spoons', 20], [/salt|cinnamon|cumin|paprika|oregano|black pepper|ginger/i, 'pinch', 'pinches', 1], [/garlic/i, 'clove', 'cloves', 4],
  [/oat|granola/i, 'bowl', 'bowls', 50], [/rice|quinoa|couscous|bulgur|buckwheat|cornmeal/i, 'bowl', 'bowls', 180, 70], [/yogh?urt|cottage|ricotta/i, 'bowl', 'bowls', 150], [/lentil|bean|chickpea|edamame|peas/i, 'bowl', 'bowls', 150, 60],
  [/cheese|cheddar|mozzarella|feta|parmesan|halloumi/i, 'slice', 'slices', 30], [/peanut|nut|almond|cashew|pistachio|seed|raisin|dates/i, 'handful', 'handfuls', 30], [/chocolate/i, 'piece', 'pieces', 10],
  [/strawberr|berr|grape|cherr|pomegranate/i, 'handful', 'handfuls', 80], [/watermelon|pineapple|mango/i, 'slice', 'slices', 120], [/plum|kiwi/i, 'piece', 'pieces', 70], [/apple|pear|orange|peach|banana/i, 'piece', 'pieces', 140], [/lemon|lime/i, 'slice', 'slices', 10],
  [/bacon|\bham\b/i, 'slice', 'slices', 25], [/sausage/i, 'sausage', 'sausages', 75], [/chicken|turkey|beef|steak|pork|lamb|salmon|tuna|cod|trout|mackerel|fish|sardine|shrimp|tofu/i, 'piece', 'pieces', 130],
  [/sweet potato|potato/i, 'potato', 'potatoes', 150], [/tomato|carrot|onion|cucumber|pepper|avocado|zucchini/i, 'piece', 'pieces', 100],
];
export function portionOf(name) {
  const p = PORTIONS.find(([re]) => re.test(name));
  if (!p) return { one: 'portion', many: 'portions', grams: 100 };
  return { one: p[1], many: p[2], grams: p[4] && /uncooked|dry/i.test(name) ? p[4] : p[3] };
}
const HALF = { 0.5: '½' };
/** "2 slices", "1½ bowls", "½ egg". */
export function sayPortion(count, p) {
  const whole = Math.floor(count); const half = count - whole >= 0.25;
  const n = HALF[count] ?? `${whole}${half ? '½' : ''}`;
  return `${n} ${count > 1 ? p.many : p.one}`;
}
