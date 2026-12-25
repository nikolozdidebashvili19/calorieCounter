---
name: IMG-Calorie
description: A picture book for food. Big flat colour tiles, drawn food, few words.
colors: { canvas: "#f8f6ee", surface: "#ffffff", sunk: "#f1efe4", leaf: "#1f7a45", leaf-deep: "#17593a", leaf-soft: "#e3f0df", breakfast: "#f2b632", lunch: "#c9462d", dinner: "#5b4a96", snack: "#a9cb62" }
typography: { family: Nunito, title: "1.875rem / 900", heading: "1.25rem / 800-900", body: "1.0625rem / 500", small: "0.9375rem" }
rounded: { card: "1.75rem", field: "1rem", button: full }
---

# Design

For complete beginners on a phone. Someone who has never counted a calorie should know where to tap.

## Rules
- One main thing per screen. Extra detail waits behind `More` (`src/components/ui.jsx`).
- Pictures first: every food has a drawing (`src/components/pictures.jsx`). A new food word goes in the `pictureOf` patterns.
- Amounts are things you can see, such as "1½ bowls" (`src/lib/portions.js`), with grams in small text.
- Plain words: "calories", not "kcal". "Past days", not "diary". Never scold, and only mention goals that were met.
- An AI feature that can't work yet says so before anyone starts it (`NotOn`, `me.ai`).

## Colour
- Each meal owns a colour. Breakfast and snack carry dark text; lunch and dinner carry white.
- Water is blue. Green means "you can press this" or "done".
- Panels are flat: no shadows, gradients or coloured side borders.

## Layout
- Five places: Today, Cook, Add, Week, More. Bottom bar on phones, sidebar on desktop.
- Press targets are at least 44px, main buttons 52px. Works down to 320px wide.

## Motion
- A plate settles when a meal lands on it. Everything else is a 140 to 300 ms press or fill, and off under reduced motion.
