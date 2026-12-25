'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { mealNow, useToday } from './client';
import { isDay } from './dates';
import { MEALS } from './nutrition';

/** Which meal and day the person is adding to, carried in the address from the plate they tapped. */
export function useAddTarget() {
  const q = useSearchParams();
  const router = useRouter();
  const today = useToday();
  const asked = q.get('meal'); const d = q.get('day');
  const meal = MEALS.includes(asked) ? asked : null;
  const day = isDay(d) && (!today || d <= today) ? d : today;
  const params = new URLSearchParams({ ...(meal && { meal }), ...(day && day !== today && { day }) }).toString();
  return { day, today, meal: meal ?? mealNow(), chosen: meal, query: params && `?${params}`, done: () => router.push(day === today ? '/home' : `/diary?day=${day}`) };
}
export const addHref = (meal, day, today) => `/scan?${new URLSearchParams({ meal, ...(day !== today && { day }) })}`;
