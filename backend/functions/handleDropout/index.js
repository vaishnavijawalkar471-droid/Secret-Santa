import { db } from '../../shared/db.js';
import { repairAfterDropout } from '../../shared/matchingEngine.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

const MAX_TRANSACTION_PARTICIPANTS = 47;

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

  const eventKey = { PK: `EVENT#${eventId}`, SK: 'META' };
  const [meta, drawMeta] = await Promise.all([
    db.get(eventKey, { ConsistentRead: true }),
    db.get({ PK: `EVENT#${eventId}`, SK: 'DRAW#META' }, { ConsistentRead: true })
  ]);
  if (!meta.Item) throw new Error('Event not found.');
  if (meta.Item.organizerId !== userId) throw new Error('Forbidden: organizer only.');
  if (meta.Item.status !== 'DRAWN') throw new Error('Dropout repair is available only after the draw.');

  const [people, assignments, restrictions] = await Promise.all([
    db.query('PK = :pk AND begins_with(SK, :prefix)', { ':pk': `EVENT#${eventId}`, ':prefix': 'PARTICIPANT#' }, { ConsistentRead: true }),
    db.query('PK = :pk AND begins_with(SK, :prefix)', { ':pk': `EVENT#${eventId}`, ':prefix': 'ASSIGNMENT#' }, { ConsistentRead: true }),
    db.get({ PK: `EVENT#${eventId}`, SK: 'RESTRICTIONS' }, { ConsistentRead: true })
  ]);
  const ids = people.Items.map(p => p.userId);
  if (ids.length - 1 > MAX_TRANSACTION_PARTICIPANTS) {
    throw new Error(`Atomic DynamoDB dropout repair currently supports up to ${MAX_TRANSACTION_PARTICIPANTS} remaining participants.`);
  }
  const oldAssignments = Object.fromEntries(assignments.Items.map(x => [x.giverId, x.recipientId]));
  const historyResults = await Promise.all(
    ids.filter(id => id !== dropoutId).map(giverId =>
      db.query('PK = :pk AND begins_with(SK, :prefix)', { ':pk': `USER#${giverId}`, ':prefix': 'HISTORY#' }, { ConsistentRead: true })
    )
  );
  const history = historyResults.flatMap(result =>
    result.Items.map(item => ({ giverId: item.giverId, recipientId: item.recipientId }))
  );

  const repaired = repairAfterDropout({
    participantIds: ids,
    assignments: oldAssignments,
    dropoutId,
    exclusions: restrictions.Item?.exclusions || [],
    history
  });

  const now = new Date().toISOString();
  const nextDrawVersion = (drawMeta.Item?.version || 1) + 1;
  const tx = [
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${dropoutId}` } } },
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${dropoutId}` } } },
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `USER#${dropoutId}`, SK: `HISTORY#${eventId}` } } },
    { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `EVENT#${eventId}`, SK: `DROPOUT#${now}#${dropoutId}`, userId: dropoutId, at: now, drawVersion: nextDrawVersion } } },
    {
      Update: {
        TableName: process.env.TABLE_NAME,
        Key: { PK: `EVENT#${eventId}`, SK: 'DRAW#META' },
        UpdateExpression: 'SET #v = :v, updatedAt = :now, lastRepairAt = :now',
        ConditionExpression: '#s = :drawn',
        ExpressionAttributeNames: { '#v': 'version', '#s': 'status' },
        ExpressionAttributeValues: { ':v': nextDrawVersion, ':drawn': 'DRAWN', ':now': now }
      }
    },
    {
      Update: {
        TableName: process.env.TABLE_NAME,
        Key: eventKey,
        UpdateExpression: 'SET participantVersion = if_not_exists(participantVersion, :zero) + :one, updatedAt = :now',
        ConditionExpression: '#s = :drawn',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':drawn': 'DRAWN', ':zero': 0, ':one': 1, ':now': now }
      }
    },
    ...Object.entries(repaired.assignments).flatMap(([giverId, recipientId]) => [
      { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${giverId}`, giverId, recipientId, updatedAt: now, drawVersion: nextDrawVersion } } },
      { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `USER#${giverId}`, SK: `HISTORY#${eventId}`, eventId, giverId, recipientId, recordedAt: now } } }
    ])
  ];
  await db.transact(tx);

  // Privacy guarantee: NEVER expose who was matched to whom (`from` / `to` pairs) in the response.
  // Only return non-identifying counts so assignments remain completely secret.
  return {
    repaired: true,
    drawVersion: nextDrawVersion,
    changedCount: repaired.changed.length,
    preservedCount: repaired.preservedCount,
    remainingCount: ids.length - 1,
    usedHistoricalFallback: repaired.usedHistoricalFallback,
    repeatedPairCount: repaired.repeatedPairs.length
  };
});
