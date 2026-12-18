import { db } from '../../shared/db.js';
import { repairAfterDropout } from '../../shared/matchingEngine.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  const dropoutId = body.dropoutId;
  if (typeof eventId !== 'string' || !eventId.trim() || typeof dropoutId !== 'string' || !dropoutId.trim()) {
    throw new Error('eventId and dropoutId are required.');
  }
  if (event.pathParameters?.eventId && body.eventId && event.pathParameters.eventId !== body.eventId) {
    throw new Error('Path eventId must match body eventId.');
  }
  const meta = await db.get({ PK: `EVENT#${eventId}`, SK: 'META' });
  if (!meta.Item) throw new Error('Event not found.');
  if (meta.Item.organizerId !== userId) throw new Error('Forbidden: organizer only.');
  if (meta.Item.status !== 'DRAWN') throw new Error('Dropout repair is available only after the draw.');
  const [people, assignments, restrictions] = await Promise.all([
    db.query('PK = :pk AND begins_with(SK, :prefix)', { ':pk': `EVENT#${eventId}`, ':prefix': 'PARTICIPANT#' }),
    db.query('PK = :pk AND begins_with(SK, :prefix)', { ':pk': `EVENT#${eventId}`, ':prefix': 'ASSIGNMENT#' }),
    db.get({ PK: `EVENT#${eventId}`, SK: 'RESTRICTIONS' })
  ]);
  const ids = people.Items.map(p => p.userId);
  const oldAssignments = Object.fromEntries(assignments.Items.map(x => [x.giverId, x.recipientId]));
  const historyResults = await Promise.all(ids.filter(id => id !== dropoutId).map(giverId => db.query('PK = :pk AND begins_with(SK, :prefix)', { ':pk': `USER#${giverId}`, ':prefix': 'HISTORY#' })));
  const history = historyResults.flatMap(result => result.Items.map(item => ({ giverId: item.giverId, recipientId: item.recipientId })));
  const repaired = repairAfterDropout({ participantIds: ids, assignments: oldAssignments, dropoutId, exclusions: restrictions.Item?.exclusions || [], history });
  const now = new Date().toISOString();
  const tx = [
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${dropoutId}` } } },
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${dropoutId}` } } },
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `USER#${dropoutId}`, SK: `HISTORY#${eventId}` } } },
    { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `EVENT#${eventId}`, SK: `DROPOUT#${now}`, userId: dropoutId, at: now } } },
    ...Object.entries(repaired.assignments).flatMap(([giverId, recipientId]) => [
      { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${giverId}`, giverId, recipientId, updatedAt: now } } },
      { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `USER#${giverId}`, SK: `HISTORY#${eventId}`, eventId, giverId, recipientId, recordedAt: now } } }
    ])
  ];
  await db.transact(tx);
  return { repaired: true, changed: repaired.changed, preservedCount: repaired.preservedCount, usedHistoricalFallback: repaired.usedHistoricalFallback };
});
