import { withUser } from '@/lib/api';
import { searchFoods } from '@/lib/foods';
export const GET = withUser(({ query }) => searchFoods((query.get('q') ?? '').slice(0, 80)));
