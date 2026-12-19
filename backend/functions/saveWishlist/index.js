import { db } from '../../shared/db.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

const ALLOWED_TIERS = new Set(['must-have', 'would-love', 'please-avoid']);

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const b = bodyOf(event);
  const eventId = event.pathParameters?.eventId || b.eventId;
  if (typeof eventId !== 'string' || !eventId.trim() || !Array.isArray(b.items)) {
    throw new Error('eventId and items[] are required.');
  }
  if (event.pathParameters?.eventId && b.eventId && event.pathParameters.eventId !== b.eventId) {
    throw new Error('Path eventId must match body eventId.');
  }
  if (b.items.some(x => !x || typeof x.title !== 'string' || !x.title.trim())) {
    throw new Error('Every wishlist item needs a title.');
  }

  const eventRecord = await db.get({ PK: `EVENT#${eventId}`, SK: 'META' });
  if (!eventRecord.Item) throw new Error('Event not found.');
  const participant = await db.get({ PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${userId}` });
  if (!participant.Item) throw new Error('Forbidden: participant only.');

  const interests = typeof b.interests === 'string' ? b.interests.trim().slice(0, 500) : '';
  const dislikes = typeof b.dislikes === 'string' ? b.dislikes.trim().slice(0, 500) : '';
  const surpriseMe = Boolean(b.surpriseMe);
  const preferredCategories = Array.isArray(b.preferredCategories)
    ? b.preferredCategories.filter(c => typeof c === 'string' && c.trim()).map(c => c.trim().slice(0, 60)).slice(0, 12)
    : [];
  const budgetPreference = b.budgetPreference !== undefined && b.budgetPreference !== '' && Number.isFinite(Number(b.budgetPreference))
    ? Number(b.budgetPreference)
    : undefined;

  await db.put({
    PK: `EVENT#${eventId}`,
    SK: `WISHLIST#${userId}`,
    userId,
    items: b.items.map(item => ({
      title: item.title.trim().slice(0, 120),
      tier: ALLOWED_TIERS.has(item.tier) ? item.tier : 'would-love',
      ...(typeof item.url === 'string' && item.url.trim() ? { url: item.url.trim().slice(0, 500) } : {}),
      ...(item.price !== undefined && item.price !== '' && Number.isFinite(Number(item.price)) ? { price: Number(item.price) } : {}),
      ...(typeof item.category === 'string' && item.category.trim() ? { category: item.category.trim().slice(0, 60) } : {})
    })),
    interests,
    dislikes,
    surpriseMe,
    preferredCategories,
    ...(budgetPreference !== undefined ? { budgetPreference } : {}),
    updatedAt: new Date().toISOString()
  });

  return { saved: true, count: b.items.length };
});
