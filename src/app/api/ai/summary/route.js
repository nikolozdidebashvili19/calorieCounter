import { generate, personContext } from '@/lib/ai/gemini';
import { summary } from '@/lib/ai/schemas';
import { body, HttpError, withUser } from '@/lib/api';
import { weeklyInsights } from '@/lib/insights';
import { day } from '@/lib/schemas';
import { z } from 'zod';

export const maxDuration = 60;
export const POST = withUser(async ({ req, user, userId }) => {
  const d = await body(req, z.object({ week: day, today: day }));
  const data = await weeklyInsights(user, d.week, d.today);
  if (!data.mealsLogged && !data.hydration.daysTracked && !data.habitCompletion) throw new HttpError(400, 'There’s nothing to summarise for this week yet.');
  return generate({ userId, schema: summary, prompt: `${personContext(user)}\n\nWeekly data (JSON): ${JSON.stringify(data)}\n\nRound every number to a whole number and give water in litres with one decimal (or fluid ounces for imperial units). In two or three neutral sentences, describe patterns in this week's tracking. Use only these numbers. No praise or criticism of amounts eaten, no advice to eat less, no judgement of missing days.` });
});
