import { db } from '../../shared/db.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) throw new Error('eventId is required.');
  if (event.pathParameters?.eventId && body.eventId && event.pathParameters.eventId !== body.eventId) {
    throw new Error('Path eventId must match body eventId.');
  }

  const eventRecord = await db.get({ PK: `EVENT#${eventId}`, SK: 'META' });
  if (!eventRecord.Item) throw new Error('Event not found.');
  if (eventRecord.Item.organizerId !== userId) throw new Error('Forbidden: organizer only.');
  if (!Array.isArray(body.exclusions)) throw new Error('exclusions[] is required.');
  if (body.exclusions.some(pair =>
    !pair ||
    typeof pair.giverId !== 'string' || !pair.giverId.trim() ||
    typeof pair.recipientId !== 'string' || !pair.recipientId.trim() ||
    pair.giverId === pair.recipientId
  )) {
    throw new Error('Every exclusion must contain distinct giverId and recipientId values.');
  }

  const participants = await db.query(
    'PK = :pk AND begins_with(SK, :prefix)',
    { ':pk': `EVENT#${eventId}`, ':prefix': 'PARTICIPANT#' }
  );
  const participantIds = new Set(participants.Items.map(participant => participant.userId));
  if (body.exclusions.some(pair =>
    !participantIds.has(pair.giverId) || !participantIds.has(pair.recipientId)
  )) {
    throw new Error('Exclusions must refer to participants in this event.');
  }

  await db.put({
    PK: `EVENT#${eventId}`,
    SK: 'RESTRICTIONS',
    exclusions: body.exclusions,
    updatedAt: new Date().toISOString()
  });
  return { saved: true, count: body.exclusions.length };
});
