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

  // Honest source tagging: Amazon Bedrock is not yet wired in this starter template,
  // so return `source: 'rule-based'` transparently rather than claiming AI generation.
  const suggestions = suggestGifts({
    budget,
    wishlist: wishlist.Item?.items || [],
    category: body.category,
    categories: body.categories || wishlist.Item?.preferredCategories || [],
    interests: [wishlist.Item?.interests || '', body.interests || ''].filter(Boolean).join(', '),
    hobbies: body.hobbies || '',
    favourites: body.favourites || '',
    dislikes: [wishlist.Item?.dislikes || '', body.dislikes || ''].filter(Boolean).join(', '),
    existingPossessions: body.existingPossessions || ''
  }).slice(0, 3);

  return {
    recipientId: assignment.Item.recipientId,
    budget,
    source: 'rule-based',
    bedrockConfigured: Boolean(process.env.BEDROCK_MODEL_ID),
    suggestions
  };
});
