import { body, dayParam, HttpError, withUser } from '@/lib/api';
import { addDays, daysFrom, weekStart } from '@/lib/dates';
import { streak } from '@/lib/nutrition';
import { day } from '@/lib/schemas';
import { HabitEntry } from '@/models';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

async function present(user, today) {
  const week = daysFrom(weekStart(today), 7);
  const done = await HabitEntry.find({ userId: user._id, completed: true, day: { $gte: addDays(today, -365), $lte: week[6] } }).select('habitId day').lean();
  return { day: today, week, habits: user.habits.map((h) => {
    const days = done.filter((d) => d.habitId === h.id).map((d) => d.day);
    return { id: h.id, name: h.name, enabled: h.enabled, custom: h.custom, week: week.map((d) => days.includes(d)), done: days.includes(today), streak: streak(days, today, addDays) };
  }) };
}
export const GET = withUser(({ user, query }) => present(user, dayParam(query)));

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('check'), id: z.string().max(60), day, completed: z.boolean() }),
  z.object({ action: z.literal('create'), name: z.string().trim().min(1, 'Name your habit').max(60), day }),
  z.object({ action: z.literal('toggle'), id: z.string().max(60), enabled: z.boolean(), day }),
  z.object({ action: z.literal('remove'), id: z.string().max(60), day }),
]);
export const POST = withUser(async ({ req, user, userId }) => {
  const d = await body(req, schema);
  if (d.action === 'create') {
    if (user.habits.length >= 30) throw new HttpError(400, 'You can keep up to 30 habits.');
    user.habits.push({ id: randomUUID(), name: d.name, enabled: true, custom: true });
  } else {
    const habit = user.habits.find((h) => h.id === d.id);
    if (!habit) throw new HttpError(404, 'That habit no longer exists.');
    if (d.action === 'check') await HabitEntry.updateOne({ userId, habitId: d.id, day: d.day }, { $set: { completed: d.completed, date: new Date() } }, { upsert: true });
    if (d.action === 'toggle') habit.enabled = d.enabled;
    if (d.action === 'remove') {
      if (!habit.custom) throw new HttpError(400, 'Built-in habits can be turned off instead.');
      user.habits = user.habits.filter((h) => h.id !== d.id);
      await HabitEntry.deleteMany({ userId, habitId: d.id });
    }
  }
  if (user.isModified()) await user.save();
  return present(user, d.day);
});
