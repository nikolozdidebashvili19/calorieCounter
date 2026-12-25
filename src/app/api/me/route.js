import { body, HttpError, withUser } from '@/lib/api';
import { ageOn } from '@/lib/dates';
import { destroyImages } from '@/lib/images';
import { presentUser } from '@/lib/me';
import { minimumGoal, MIN_AGE } from '@/lib/nutrition';
import { meSchema } from '@/lib/schemas';
import { Image, OWNED, User } from '@/models';

export const GET = withUser(({ user }) => presentUser(user));

export const PATCH = withUser(async ({ req, user }) => {
  const data = await body(req, meSchema);
  if (data.name) user.name = data.name;
  if (data.dateOfBirth) {
    const age = ageOn(data.dateOfBirth);
    if (age < 0 || age > 120) throw new HttpError(400, 'Check your date of birth.');
    if (age < MIN_AGE) throw new HttpError(400, `IMG-Calorie is for people aged ${MIN_AGE} and over.`, 'too_young');
    user.dateOfBirth = new Date(data.dateOfBirth);
  }
  if (data.consent) user.consentAt ??= new Date();
  for (const [k, v] of Object.entries(data.preferences ?? {})) {
    if (k === 'notifications') for (const [n, value] of Object.entries(v)) user.set(`preferences.notifications.${n}`, value);
    else if (k === 'macroGoals') for (const [n, value] of Object.entries(v)) user.set(`preferences.macroGoals.${n}`, value ?? undefined);
    else user.set(`preferences.${k}`, v);
  }
  const min = minimumGoal(ageOn(user.dateOfBirth));
  const goal = user.preferences.calorieGoal;
  if (goal && goal < min) {
    if (data.preferences?.calorieGoal) throw new HttpError(400, `Goals here start at ${min.toLocaleString('en')} kcal, so your body gets enough energy. For a lower target, talk with a doctor or dietitian.`, 'goal_too_low');
    user.preferences.calorieGoal = null; // the age changed, so the old goal no longer applies
  }
  if (data.onboarded) {
    if (!user.dateOfBirth || !user.consentAt) throw new HttpError(400, 'Add your date of birth and consent to finish.');
    user.onboardedAt ??= new Date();
  }
  await user.save();
  return presentUser(user);
});

/** ?scope=data keeps the account and clears tracked data; ?scope=account removes everything. */
export const DELETE = withUser(async ({ user, userId, query }) => {
  const scope = query.get('scope');
  if (!['data', 'account'].includes(scope)) throw new HttpError(400, 'Choose what to delete.');
  await destroyImages(await Image.find({ userId }).select('-data'));
  await Promise.all(OWNED.map((m) => m.deleteMany({ userId })));
  if (scope === 'account') await User.deleteOne({ _id: user._id });
});
