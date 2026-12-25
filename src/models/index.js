import 'server-only';
import mongoose, { Schema } from 'mongoose';

const { ObjectId } = Schema.Types;
const owner = { type: ObjectId, ref: 'User', required: true, index: true };
const created = { timestamps: { createdAt: true, updatedAt: false } };
const sub = (def) => new Schema(def, { _id: false });
const nutrition = { calories: { type: Number, default: 0 }, protein: { type: Number, default: 0 }, carbohydrates: { type: Number, default: 0 }, fat: { type: Number, default: 0 }, fiber: { type: Number, default: 0 } };
const model = (name, schema) => mongoose.models[name] ?? mongoose.model(name, schema);

export const DEFAULT_HABITS = [['water', 'Drink water'], ['fruit', 'Eat fruits'], ['vegetables', 'Eat vegetables'], ['breakfast', 'Eat breakfast'], ['walk', 'Take a walk'], ['exercise', 'Exercise'], ['sleep', 'Consistent sleep schedule']]
  .map(([id, name]) => ({ id, name, enabled: true, custom: false }));

const reminder = (time) => ({ enabled: { type: Boolean, default: false }, times: { type: [String], default: time } });

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  googleId: { type: String, select: false },
  dateOfBirth: Date,
  consentAt: Date,
  onboardedAt: Date,
  preferences: {
    language: { type: String, default: 'English' },
    unitSystem: { type: String, enum: ['metric', 'imperial'], default: 'metric' },
    goals: { type: [String], default: [] },
    dietaryPreferences: { type: [String], default: [] },
    customDiet: { type: String, default: '' },
    allergies: { type: [String], default: [] },
    avoidFoods: { type: [String], default: [] },
    calorieGoal: { type: Number, default: null },
    macroGoals: { protein: Number, carbohydrates: Number, fat: Number, fiber: Number },
    waterGoalMl: { type: Number, default: 2000 },
    preferredCupSizeMl: { type: Number, default: 250 },
    activityLevel: { type: String, default: 'light' },
    trackWeight: { type: Boolean, default: false },
    trackActivity: { type: Boolean, default: false },
    notifications: {
      water: reminder(['10:00', '13:00', '16:00', '19:00']),
      meals: reminder(['08:30', '13:00', '19:30']),
      summary: reminder(['21:00']),
      habits: reminder(['20:00']),
    },
  },
  habits: { type: [sub({ id: String, name: String, enabled: Boolean, custom: Boolean })], default: () => DEFAULT_HABITS },
}, created));

export const FoodEntry = model('FoodEntry', new Schema({
  userId: owner,
  day: { type: String, required: true }, // the user's local calendar day; totals group on this
  date: { type: Date, required: true },
  mealType: { type: String, required: true },
  mealName: { type: String, required: true },
  imageUrl: String,
  items: [sub({ name: String, quantityGrams: Number, ...nutrition })],
  source: { type: String, default: 'manual' },
  estimated: { type: Boolean, default: false },
}, created).index({ userId: 1, day: 1 }));

export const FridgeInventory = model('FridgeInventory', new Schema({
  userId: { ...owner, unique: true },
  ingredients: [sub({ name: String, englishName: String, quantity: String, confirmed: Boolean, expirationDate: Date })],
  lastScannedAt: Date,
}));

export const Recipe = model('Recipe', new Schema({
  userId: owner,
  name: { type: String, required: true },
  englishName: String,
  mealType: String,
  difficulty: { type: String, default: 'Easy' },
  ingredients: [sub({ name: String, englishName: String, grams: Number, quantity: String, foodId: String, per100g: { type: sub(nutrition), default: undefined } })],
  instructions: [String],
  preparationMinutes: Number,
  servings: { type: Number, default: 1 },
  nutritionPerServing: nutrition,
  estimatedIngredients: [String],
  unmatchedIngredients: [String],
  source: { type: String, default: 'user' },
  saved: { type: Boolean, default: true }, // planner recipes stay out of the library until saved
  isFavorite: { type: Boolean, default: false },
}, created));

export const MealPlan = model('MealPlan', new Schema({
  userId: owner,
  weekStarting: { type: String, required: true },
  meals: [{ day: String, mealType: String, recipeId: { type: ObjectId, ref: 'Recipe' }, status: { type: String, enum: ['planned', 'prepared', 'eaten'], default: 'planned' }, entryId: ObjectId }],
}, created).index({ userId: 1, weekStarting: 1 }, { unique: true }));

export const GroceryList = model('GroceryList', new Schema({
  userId: owner,
  active: { type: Boolean, default: true },
  items: [{ name: String, quantity: String, category: String, purchased: { type: Boolean, default: false }, sources: [String] }],
}, created).index({ userId: 1 }, { unique: true, partialFilterExpression: { active: true }, name: 'one_active_list' }));

const daily = { userId: owner, day: { type: String, required: true }, date: { type: Date, required: true } };
export const WaterEntry = model('WaterEntry', new Schema({ ...daily, amountMl: { type: Number, required: true } }, created).index({ userId: 1, day: 1 }));
export const ActivityEntry = model('ActivityEntry', new Schema({ ...daily, activityType: String, label: String, durationMinutes: Number, distanceKm: Number }, created));
export const WeightEntry = model('WeightEntry', new Schema({ ...daily, weightKg: { type: Number, required: true } }, created));
export const HabitEntry = model('HabitEntry', new Schema({ ...daily, habitId: { type: String, required: true }, completed: Boolean }).index({ userId: 1, habitId: 1, day: 1 }, { unique: true }));
export const Image = model('Image', new Schema({ userId: owner, publicId: String, contentType: String, data: Buffer }, created));
export const RateLimit = model('RateLimit', new Schema({ _id: String, count: Number, expiresAt: { type: Date, expires: 0 } }));

/** Everything that belongs to one person, for data and account deletion. */
export const OWNED = [FoodEntry, FridgeInventory, Recipe, MealPlan, GroceryList, WaterEntry, ActivityEntry, WeightEntry, HabitEntry, Image];
