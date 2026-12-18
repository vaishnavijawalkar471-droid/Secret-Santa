import { db } from '../../shared/db.js';
import { suggestGifts } from '../../shared/giftSuggestions.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) throw new Error('eventId is required.');
  if (event.pathParameters?.eventId && body.eventId && event.pathParameters.eventId !== body.eventId) {
    throw new Error('Path eventId must match body eventId.');
  }

  const [eventRecord, assignment] = await Promise.all([
    db.get({ PK: `EVENT#${eventId}`, SK: 'META' }),
    db.get({ PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${userId}` })
  ]);
  if (!eventRecord.Item) throw new Error('Event not found.');
  if (!assignment.Item) throw new Error('Your assignment is not available.');

  const wishlist = await db.get({
    PK: `EVENT#${eventId}`,
    SK: `WISHLIST#${assignment.Item.recipientId}`
  });
  const budget = Number(body.budget ?? eventRecord.Item.budget);
  const suggestions = suggestGifts({
    budget,
    wishlist: wishlist.Item?.items || [],
    category: body.category
  });
  return { recipientId: assignment.Item.recipientId, budget, suggestions };
});
