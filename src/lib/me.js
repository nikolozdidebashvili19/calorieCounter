import { ADULT_AGE, macroTargets, minimumGoal } from './nutrition';
import { ageOn } from './dates';

/** The user as the client sees it. */
export function presentUser(u) {
  const prefs = u.preferences.toObject ? u.preferences.toObject() : u.preferences;
  const age = ageOn(u.dateOfBirth);
  return {
    id: String(u._id), name: u.name, email: u.email, dateOfBirth: u.dateOfBirth?.toISOString().slice(0, 10) ?? null,
    isAdult: age != null && age >= ADULT_AGE, minimumGoal: minimumGoal(age), onboarded: Boolean(u.onboardedAt), consented: Boolean(u.consentAt),
    preferences: prefs, macroTargets: macroTargets(prefs), ai: Boolean(process.env.GEMINI_API_KEY),
  };
}
