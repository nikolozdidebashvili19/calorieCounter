import { body, HttpError, withUser } from '@/lib/api';
import { ageOn } from '@/lib/dates';
import { maintenanceCalories } from '@/lib/nutrition';
import { energySchema } from '@/lib/schemas';

export const POST = withUser(async ({ req, user }) => {
  const data = await body(req, energySchema);
  const calories = maintenanceCalories({ ...data, age: ageOn(user.dateOfBirth) });
  if (calories == null) throw new HttpError(403, 'This calculator is for adults only.');
  return { calories };
});
