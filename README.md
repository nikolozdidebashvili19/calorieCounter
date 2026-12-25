# IMG-Calorie

Photograph food, plan meals from your fridge, and keep track of water and habits. Mobile-first web app built with Next.js, MongoDB and Google Gemini.

## Run it locally

1. `npm install`
2. Copy `.env.example` to `.env.local`. Set `AUTH_SECRET` (`npx auth secret` prints one) and, for AI features, `GEMINI_API_KEY`.
3. Start a database: `npm run dev:db` runs a local MongoDB (downloaded once, data kept in `~/.img-calorie-db`). Or set `MONGODB_URI` to an Atlas cluster and skip this.
4. `npm run dev`, then open http://localhost:3000

Without a Gemini key everything except the AI features works. Without Cloudinary, meal photos are stored in MongoDB. Google sign-in appears once its two keys are set (callback: `/api/auth/callback/google`).

## Checks

- `npm test`: unit tests plus an API test against a real MongoDB, with local stand-ins for Gemini and Open Food Facts
- `npm run lint`, `npm run build`

## How it fits together

| Where | What |
|---|---|
| `src/lib/nutrition.js`, `foods.js` | Every total, average and recipe calculation. AI never does arithmetic |
| `src/lib/restrictions.js` | Allergy and diet rules, applied to AI output on the server |
| `src/lib/ai/` | Gemini calls, response schemas, prompts |
| `src/lib/api.js` | `withUser`: authentication, validation and error handling for each route |
| `src/models/` | Mongoose models |
| `src/app/(app)/` | Screens |
| `DESIGN.md`, `src/components/pictures.jsx` | Look and wording rules, food drawings |

## Food data

`src/lib/data/starter-foods.js` holds about 170 common foods with rounded reference values. `foods.json` is empty until you run `npm run data:foods`, which adds USDA FoodData Central records. Get a free key and set `FDC_API_KEY`; the shared demo key allows about 10 requests per half day.

## Deploy

Import the repo in Vercel, add the variables from `.env.example` and use an Atlas `MONGODB_URI`. Weekly planning can run for up to 120 seconds, so check your plan's function limit.
