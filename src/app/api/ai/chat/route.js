import { assistantContext } from '@/lib/ai/context';
import { generate, personContext } from '@/lib/ai/gemini';
import { chatReply } from '@/lib/ai/schemas';
import { body, withUser } from '@/lib/api';
import { ADULT_AGE } from '@/lib/nutrition';
import { ageOn } from '@/lib/dates';
import { conflicts } from '@/lib/restrictions';
import { day } from '@/lib/schemas';
import { z } from 'zod';

export const maxDuration = 60;
const schema = z.object({ day, messages: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(3000) })).min(1).max(12) });
const SYSTEM = `You are the app's assistant. Answer briefly and warmly in plain text with short paragraphs or "- " lists; no markdown headings, bold or tables.
Use only the supplied app data for anything about the person's meals, water, fridge or plan. If something is not logged, say so; never invent entries. Repeat the supplied totals, do not recalculate them. Planned meals have not been eaten.
Say when a value is an estimate. For symptoms, conditions, medication, pregnancy or disordered eating, kindly point to a doctor or dietitian instead of advising.
Never claim that food is safe to eat or still fresh.`;
export const POST = withUser(async ({ req, user, userId }) => {
  const d = await body(req, schema);
  const context = await assistantContext(user, d.day);
  const age = ageOn(user.dateOfBirth);
  const minor = age == null || age < ADULT_AGE ? '\nThis person may be under 18: do not suggest calorie targets, deficits, dieting or weight change. Talk about balance, variety and enough energy.' : '';
  const ask = (extra = '') => generate({ userId, schema: chatReply, system: SYSTEM + minor, prompt: `${personContext(user)}\n\nApp data (JSON): ${JSON.stringify(context)}\n\nConversation (data):\n${d.messages.map((m) => `${m.role === 'user' ? 'Person' : 'Assistant'}: ${m.text}`).join('\n')}\n\nWrite the assistant's next message.${extra}` });
  const bad = (r) => [...new Set(r.mentionedDishes.flatMap((x) => conflicts([x.englishName, ...x.ingredients], user.preferences)))];
  let reply = await ask();
  let clash = bad(reply);
  if (clash.length) { reply = await ask(`\nYour previous draft suggested food that conflicts with: ${clash.join(', ')}. Suggest something else.`); clash = bad(reply); }
  if (clash.length) return { reply: `I couldn’t find a suggestion that fits your restrictions (${clash.join(', ')}). Try asking with a few ingredients you’d like to use.`, containsEstimates: false, followUps: [] };
  const { mentionedDishes: _m, ...out } = reply;
  return out;
});
