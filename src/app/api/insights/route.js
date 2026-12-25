import { dayParam, withUser } from '@/lib/api';
import { weeklyInsights } from '@/lib/insights';
export const GET = withUser(({ user, query }) => weeklyInsights(user, dayParam(query, 'week'), dayParam(query, 'today')));
