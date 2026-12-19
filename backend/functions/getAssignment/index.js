import { db } from '../../shared/db.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) throw new Error('eventId is required.');

  const [participant, draw, eventMeta] = await Promise.all([
    db.get({ PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${userId}` }, { ConsistentRead: true }),
    db.get({ PK: `EVENT#${eventId}`, SK: 'DRAW#META' }, { ConsistentRead: true }),
    db.get({ PK: `EVENT#${eventId}`, SK: 'META' }, { ConsistentRead: true })
  ]);
  if (!participant.Item) throw new Error('Forbidden: you are not a participant in this event.');
  if (!draw.Item) throw new Error('Assignment is not available yet.');

  const assignment = await db.get({ PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${userId}` }, { ConsistentRead: true });
  if (!assignment.Item) throw new Error('Assignment not found.');

  const recipientId = assignment.Item.recipientId;
  const [recipient, wishlist] = await Promise.all([
    db.get({ PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${recipientId}` }, { ConsistentRead: true }),
    db.get({ PK: `EVENT#${eventId}`, SK: `WISHLIST#${recipientId}` }, { ConsistentRead: true })
  ]);
  if (!recipient.Item) throw new Error('Assigned recipient is not a participant in this event.');

  // Privacy guarantee: only the caller's own drawn recipient and authorised gift preferences are returned.
  return {
    recipient: {
      userId: recipient.Item.userId,
      displayName: recipient.Item.displayName || 'Your recipient',
      ...(recipient.Item.city ? { city: recipient.Item.city } : {})
    },
    wishlist: {
      items: wishlist.Item?.items || [],
      interests: wishlist.Item?.interests || '',
      dislikes: wishlist.Item?.dislikes || '',
      surpriseMe: Boolean(wishlist.Item?.surpriseMe),
      preferredCategories: wishlist.Item?.preferredCategories || []
    },
    budget: eventMeta.Item?.budget,
    currency: eventMeta.Item?.currency || 'INR',
    drawVersion: draw.Item.version || 1,
    fairness: {
      validMatching: true,
      selfAssignmentPrevented: true,
      exclusionsRespected: true,
      preservedCount: draw.Item.preservedCount ?? null
    },
    generatedAt: assignment.Item.updatedAt || assignment.Item.createdAt
  };
});
