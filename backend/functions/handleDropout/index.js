import { db } from '../../shared/db.js';
import { repairAfterDropout } from '../../shared/matchingEngine.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

const MAX_TRANSACTION_PARTICIPANTS = 47;

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  const dropoutId = body.dropoutId;
  const isPreview = Boolean(body.dryRun || body.preview);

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

  // Privacy-safe preview: returns feasibility and counts only without mutating DynamoDB.
  let repaired;
  try {
    repaired = repairAfterDropout({
      participantIds: ids,
      assignments: oldAssignments,
      dropoutId,
      exclusions: restrictions.Item?.exclusions || [],
      history
    });
  } catch (err) {
    if (isPreview) {
      return {
        preview: true,
        repaired: false,
        feasible: false,
        reason: err.message,
        totalPrevious: Object.keys(oldAssignments).length,
        remainingCount: Math.max(0, ids.filter(id => id !== dropoutId).length),
        drawVersion: drawMeta.Item?.version || 1,
        alreadyRevealedNotice: 'An assignment already revealed cannot be unseen.'
      };
    }
    throw err;
  }

  const currentVersion = drawMeta.Item?.version || 1;
  if (body.expectedDrawVersion !== undefined && Number(body.expectedDrawVersion) !== currentVersion) {
    const err = new Error('Draw version changed due to a concurrent update. Please refresh and preview again.');
    err.name = 'ConditionalCheckFailedException';
    throw err;
  }

  if (isPreview) {
    return {
      preview: true,
      repaired: false,
      feasible: true,
      drawVersion: currentVersion,
      totalPrevious: Object.keys(oldAssignments).length,
      changedCount: repaired.changed.length,
      preservedCount: repaired.preservedCount,
      remainingCount: ids.length - 1,
      usedHistoricalFallback: repaired.usedHistoricalFallback,
      repeatedPairCount: repaired.repeatedPairs.length,
      constraintsSatisfied: true,
      alreadyRevealedNotice: 'An assignment already revealed cannot be unseen.'
    };
  }

  const now = new Date().toISOString();
  const nextDrawVersion = currentVersion + 1;
  const tx = [
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${dropoutId}` } } },
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${dropoutId}` } } },
    { Delete: { TableName: process.env.TABLE_NAME, Key: { PK: `USER#${dropoutId}`, SK: `HISTORY#${eventId}` } } },
    { Put: { TableName: process.env.TABLE_NAME, Item: { PK: `EVENT#${eventId}`, SK: `DROPOUT#${now}#${dropoutId}`, userId: dropoutId, at: now, drawVersion: nextDrawVersion } } },
    {
      Update: {
        TableName: process.env.TABLE_NAME,
        Key: { PK: `EVENT#${eventId}`, SK: 'DRAW#META' },
        UpdateExpression: 'SET #v = :v, updatedAt = :now, lastRepairAt = :now, preservedCount = :pc, changedCount = :cc',
        ConditionExpression: '#s = :drawn AND #v = :expectedVersion',
        ExpressionAttributeNames: { '#v': 'version', '#s': 'status' },
        ExpressionAttributeValues: {
          ':v': nextDrawVersion,
          ':expectedVersion': currentVersion,
          ':drawn': 'DRAWN',
          ':now': now,
          ':pc': repaired.preservedCount,
          ':cc': repaired.changed.length
        }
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
  return {
    repaired: true,
    feasible: true,
    drawVersion: nextDrawVersion,
    totalPrevious: Object.keys(oldAssignments).length,
    changedCount: repaired.changed.length,
    preservedCount: repaired.preservedCount,
    remainingCount: ids.length - 1,
    usedHistoricalFallback: repaired.usedHistoricalFallback,
    repeatedPairCount: repaired.repeatedPairs.length,
    constraintsSatisfied: true,
    alreadyRevealedNotice: 'An assignment already revealed cannot be unseen. Only affected participants should be notified.'
  };
});
