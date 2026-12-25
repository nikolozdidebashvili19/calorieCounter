import { body, json, withUser } from '@/lib/api';
import { buildRecipe } from '@/lib/recipes';
import { recipeSchema } from '@/lib/schemas';
import { Recipe } from '@/models';

export const GET = withUser(({ userId }) => Recipe.find({ userId, saved: true }).sort({ isFavorite: -1, createdAt: -1 }).lean());
export const POST = withUser(async ({ req, userId }) => json(await Recipe.create({ ...buildRecipe(await body(req, recipeSchema)), userId }), 201));
