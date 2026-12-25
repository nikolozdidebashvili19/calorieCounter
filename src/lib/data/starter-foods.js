// Common foods, per 100 g: name (aliases) | grocery category | kcal protein carbs fat fiber
// Typical reference values, rounded. `npm run data:foods` adds the full USDA dataset next to these.
const TABLE = `
Tomato (cherry tomatoes)|Vegetables|18 0.9 3.9 0.2 1.2
Onion (red onion, yellow onion)|Vegetables|40 1.1 9.3 0.1 1.7
Garlic (garlic clove)|Vegetables|149 6.4 33.1 0.5 2.1
Carrot|Vegetables|41 0.9 9.6 0.2 2.8
Potato|Vegetables|77 2 17.5 0.1 2.1
Sweet potato|Vegetables|86 1.6 20.1 0.1 3
Broccoli|Vegetables|34 2.8 6.6 0.4 2.6
Cauliflower|Vegetables|25 1.9 5 0.3 2
Spinach (baby spinach)|Vegetables|23 2.9 3.6 0.4 2.2
Lettuce (romaine, salad leaves, mixed greens)|Vegetables|17 1.2 3.3 0.3 2.1
Kale|Vegetables|35 2.9 4.4 1.5 4.1
Arugula (rocket)|Vegetables|25 2.6 3.7 0.7 1.6
Cucumber|Vegetables|15 0.7 3.6 0.1 0.5
Bell pepper (red pepper, green pepper, yellow pepper, capsicum)|Vegetables|26 1 6 0.3 2.1
Chili pepper (chilli, jalapeno)|Vegetables|40 1.9 8.8 0.4 1.5
Zucchini (courgette)|Vegetables|17 1.2 3.1 0.3 1
Eggplant (aubergine)|Vegetables|25 1 5.9 0.2 3
Mushroom (button mushrooms)|Vegetables|22 3.1 3.3 0.3 1
Cabbage|Vegetables|25 1.3 5.8 0.1 2.5
Celery|Vegetables|14 0.7 3 0.2 1.6
Asparagus|Vegetables|20 2.2 3.9 0.1 2.1
Green beans|Vegetables|31 1.8 7 0.2 2.7
Green peas (peas)|Vegetables|81 5.4 14.5 0.4 5.7
Corn (sweetcorn)|Vegetables|86 3.3 18.7 1.4 2
Beetroot (beet)|Vegetables|43 1.6 9.6 0.2 2.8
Pumpkin|Vegetables|26 1 6.5 0.1 0.5
Butternut squash|Vegetables|45 1 11.7 0.1 2
Leek|Vegetables|61 1.5 14.2 0.3 1.8
Spring onion (scallion, green onion)|Vegetables|32 1.8 7.3 0.2 2.6
Radish|Vegetables|16 0.7 3.4 0.1 1.6
Ginger (fresh ginger)|Vegetables|80 1.8 17.8 0.8 2
Parsley (fresh parsley)|Vegetables|36 3 6.3 0.8 3.3
Cilantro (coriander leaves, fresh coriander)|Vegetables|23 2.1 3.7 0.5 2.8
Basil (fresh basil)|Vegetables|23 3.2 2.7 0.6 1.6
Dill (fresh dill)|Vegetables|43 3.5 7 1.1 2.1
Olives (black olives, green olives)|Vegetables|116 0.8 6 10.9 1.6
Avocado|Fruits|160 2 8.5 14.7 6.7
Apple|Fruits|52 0.3 13.8 0.2 2.4
Banana|Fruits|89 1.1 22.8 0.3 2.6
Orange|Fruits|47 0.9 11.8 0.1 2.4
Lemon|Fruits|29 1.1 9.3 0.3 2.8
Lemon juice|Fruits|22 0.4 6.9 0.2 0.3
Lime|Fruits|30 0.7 10.5 0.2 2.8
Strawberries|Fruits|32 0.7 7.7 0.3 2
Blueberries|Fruits|57 0.7 14.5 0.3 2.4
Raspberries|Fruits|52 1.2 11.9 0.7 6.5
Mixed berries (berries)|Fruits|50 0.9 12 0.4 3.5
Grapes|Fruits|69 0.7 18.1 0.2 0.9
Pear|Fruits|57 0.4 15.2 0.1 3.1
Peach|Fruits|39 0.9 9.5 0.3 1.5
Plum|Fruits|46 0.7 11.4 0.3 1.4
Cherries|Fruits|63 1.1 16 0.2 2.1
Pineapple|Fruits|50 0.5 13.1 0.1 1.4
Mango|Fruits|60 0.8 15 0.4 1.6
Kiwi|Fruits|61 1.1 14.7 0.5 3
Watermelon|Fruits|30 0.6 7.6 0.2 0.4
Pomegranate|Fruits|83 1.7 18.7 1.2 4
Raisins|Fruits|299 3.1 79.2 0.5 3.7
Dates|Fruits|282 2.5 75 0.4 8
Chicken breast, raw (chicken, chicken fillet)|Meat and fish|120 22.5 0 2.6 0
Chicken breast, cooked (grilled chicken)|Meat and fish|165 31 0 3.6 0
Chicken thigh, raw|Meat and fish|121 19.7 0 4.1 0
Turkey breast, raw (turkey)|Meat and fish|114 23.7 0.1 1.5 0
Ground turkey, raw (turkey mince)|Meat and fish|148 19.7 0 7.7 0
Ground beef 85%, raw (beef mince, minced beef, ground beef)|Meat and fish|215 18.6 0 15 0
Beef steak, raw (beef, sirloin)|Meat and fish|150 22 0 6.5 0
Pork loin, raw (pork, pork chop)|Meat and fish|143 21.4 0 5.7 0
Lamb, raw|Meat and fish|230 17.9 0 17.1 0
Bacon, raw|Meat and fish|417 12.6 1.3 39.7 0
Ham|Meat and fish|145 20.9 1.5 5.5 0
Pork sausage (sausage)|Meat and fish|288 15.4 1.4 24.8 0
Salmon, raw|Meat and fish|208 20.4 0 13.4 0
Tuna, canned in water (tuna)|Meat and fish|116 25.5 0 0.8 0
Cod, raw (white fish)|Meat and fish|82 17.8 0 0.7 0
Trout, raw|Meat and fish|141 19.9 0 6.2 0
Mackerel, raw|Meat and fish|205 18.6 0 13.9 0
Sardines, canned in oil (sardines)|Meat and fish|208 24.6 0 11.5 0
Shrimp, raw (prawns)|Meat and fish|85 20.1 0 0.5 0
Egg (whole egg, eggs)|Dairy|143 12.6 0.7 9.5 0
Egg white|Dairy|52 10.9 0.7 0.2 0
Whole milk (milk)|Dairy|61 3.2 4.8 3.3 0
Low-fat milk (skim milk)|Dairy|42 3.4 5 1 0
Plain yogurt (yogurt, yoghurt)|Dairy|61 3.5 4.7 3.3 0
Greek yogurt, nonfat (greek yogurt)|Dairy|59 10.2 3.6 0.4 0
Kefir|Dairy|52 3.6 4.7 2 0
Cheddar cheese (cheese, cheddar)|Dairy|403 22.9 3.1 33.3 0
Mozzarella|Dairy|280 27.5 3.1 17.1 0
Feta cheese (feta)|Dairy|264 14.2 4.1 21.3 0
Parmesan|Dairy|392 35.8 3.2 25.8 0
Cottage cheese|Dairy|98 11.1 3.4 4.3 0
Cream cheese|Dairy|342 5.9 4.1 34.2 0
Ricotta|Dairy|174 11.3 3 13 0
Halloumi|Dairy|320 22 2 25 0
Butter|Dairy|717 0.9 0.1 81.1 0
Heavy cream (cream)|Dairy|340 2.8 2.7 36.1 0
Sour cream|Dairy|198 2.4 4.6 19.4 0
White rice, uncooked (rice, basmati rice, jasmine rice)|Grains|365 7.1 80 0.7 1.3
White rice, cooked (cooked rice)|Grains|130 2.7 28.2 0.3 0.4
Brown rice, uncooked (brown rice)|Grains|367 7.5 76.2 3.2 3.6
Pasta, dry (pasta, spaghetti, penne, macaroni)|Grains|371 13 74.7 1.5 3.2
Pasta, cooked (cooked pasta)|Grains|158 5.8 30.9 0.9 1.8
Rolled oats (oats, oatmeal, porridge oats)|Grains|379 13.2 67.7 6.5 10.1
Quinoa, uncooked (quinoa)|Grains|368 14.1 64.2 6.1 7
Couscous, dry (couscous)|Grains|376 12.8 77.4 0.6 5
Bulgur, dry (bulgur)|Grains|342 12.3 75.9 1.3 12.5
Buckwheat, dry (buckwheat)|Grains|343 13.3 71.5 3.4 10
Wheat flour (flour, all-purpose flour, plain flour)|Grains|364 10.3 76.3 1 2.7
Whole wheat bread (wholegrain bread, whole grain bread)|Grains|252 12.5 42.7 3.5 6
White bread (bread, toast)|Grains|266 8.9 49.4 3.3 2.7
Flour tortilla (tortilla, wrap)|Grains|304 8.2 49.6 8.1 3.3
Pita bread (pita)|Grains|275 9.1 55.7 1.2 2.2
Egg noodles, dry (noodles)|Grains|384 14.2 71.3 4.4 3.3
Granola|Grains|471 10 64 20 7
Cornmeal (corn flour, polenta)|Grains|370 7.1 79.5 1.8 3.9
Black beans, cooked (black beans)|Other|132 8.9 23.7 0.5 8.7
Kidney beans, cooked (kidney beans, red beans, beans)|Other|127 8.7 22.8 0.5 6.4
Chickpeas, cooked (chickpeas, garbanzo beans)|Other|164 8.9 27.4 2.6 7.6
Lentils, dry (red lentils)|Other|352 24.6 63.4 1.1 10.7
Lentils, cooked (lentils)|Other|116 9 20.1 0.4 7.9
Tofu, firm (tofu)|Other|144 17.3 2.8 8.7 2.3
Hummus|Other|166 7.9 14.3 9.6 6
Edamame|Other|121 11.9 8.9 5.2 5.2
Peanut butter|Other|588 25.1 20 50.4 6
Peanuts|Other|567 25.8 16.1 49.2 8.5
Almonds|Other|579 21.2 21.6 49.9 12.5
Walnuts|Other|654 15.2 13.7 65.2 6.7
Cashews|Other|553 18.2 30.2 43.9 3.3
Pistachios|Other|560 20.2 27.2 45.3 10.6
Hazelnuts|Other|628 15 16.7 60.8 9.7
Chia seeds|Other|486 16.5 42.1 30.7 34.4
Flaxseed (flax seeds, linseed)|Other|534 18.3 28.9 42.2 27.3
Sunflower seeds|Other|584 20.8 20 51.5 8.6
Pumpkin seeds|Other|559 30.2 10.7 49.1 6
Sesame seeds|Other|573 17.7 23.5 49.7 11.8
Tahini|Other|595 17 21.2 53.8 9.3
Olive oil (extra virgin olive oil)|Other|884 0 0 100 0
Vegetable oil (sunflower oil, canola oil, oil)|Other|884 0 0 100 0
Coconut milk|Other|230 2.3 5.5 23.8 2.2
Oat milk|Other|48 0.8 6.7 1.5 0.8
Soy milk|Other|43 2.6 4.9 1.5 0.2
Almond milk, unsweetened (almond milk)|Other|15 0.6 0.6 1.2 0.2
Sugar (white sugar, brown sugar)|Other|387 0 100 0 0
Honey|Other|304 0.3 82.4 0 0.2
Maple syrup|Other|260 0 67 0.1 0
Jam|Other|278 0.4 68.9 0.1 1.1
Dark chocolate (chocolate)|Other|579 7.3 48 40 10.5
Soy sauce|Other|53 8.1 4.9 0.6 0.8
Vinegar (apple cider vinegar, balsamic vinegar)|Other|21 0 0.9 0 0
Mustard|Other|60 3.7 5.8 3.3 4
Mayonnaise|Other|680 1 0.6 74.9 0
Ketchup|Other|101 1 27.4 0.1 0.3
Tomato paste|Other|82 4.3 18.9 0.5 4.1
Canned tomatoes (chopped tomatoes, crushed tomatoes, tomato sauce)|Other|32 1.6 7.3 0.3 1.9
Vegetable broth (broth, stock, chicken broth, chicken stock)|Other|6 0.4 0.9 0.1 0
Salt (sea salt)|Other|0 0 0 0 0
Water|Other|0 0 0 0 0
Black pepper (pepper, ground pepper)|Other|251 10.4 64 3.3 25.3
Cinnamon|Other|247 4 80.6 1.2 53.1
Cumin (ground cumin)|Other|375 17.8 44.2 22.3 10.5
Paprika (smoked paprika)|Other|282 14.1 54 12.9 34.9
Dried oregano (oregano)|Other|265 9 68.9 4.3 42.5
Coffee, black (coffee)|Other|1 0.1 0 0 0
Orange juice|Other|45 0.7 10.4 0.2 0.2
`;

export const STARTER_FOODS = TABLE.trim().split('\n').map((line) => {
  const [label, category, numbers] = line.split('|');
  const [, name, aliases] = label.match(/^(.*?)(?: \((.*)\))?$/);
  const [calories, protein, carbohydrates, fat, fiber] = numbers.split(' ').map(Number);
  return { id: `s:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name, aliases: aliases?.split(', ') ?? [], category, source: 'reference', calories, protein, carbohydrates, fat, fiber };
});
