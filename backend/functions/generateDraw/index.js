import { db } from '../../shared/db.js';
import { generateMatching } from '../../shared/matchingEngine.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

const MAX_TRANSACTION_PARTICIPANTS = 48;

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) throw new Error('eventId is required.');
  if (event.pathParameters?.eventId && body.eventId && event.pathParameters.eventId !== body.eventId) {
    throw new Error('Path eventId must match body eventId.');
  }

  const eventKey = { PK: `EVENT#${eventId}`, SK: 'META' };
  const meta = await db.get(eventKey, { ConsistentRead: true });
  if (!meta.Item) throw new Error('Event not found.');
  if (meta.Item.organizerId !== userId) throw new Error('Forbidden: organizer only.');
  if (meta.Item.status !== 'OPEN') throw new Error('Draw already generated. Use the controlled redraw/dropout workflow.');

  const [people, restrictions] = await Promise.all([
    db.query(
      'PK = :pk AND begins_with(SK, :prefix)',
      { ':pk': `EVENT#${eventId}`, ':prefix': 'PARTICIPANT#' },
      { ConsistentRead: true }
    ),
    db.get({ PK: `EVENT#${eventId}`, SK: 'RESTRICTIONS' }, { ConsistentRead: true })
  ]);
  const participantIds = people.Items.map(person => person.userId);
  if (participantIds.length > MAX_TRANSACTION_PARTICIPANTS) {
    throw new Error(`Atomic DynamoDB draws currently support up to ${MAX_TRANSACTION_PARTICIPANTS} participants.`);
  }

  const historyResults = await Promise.all(participantIds.map(giverId =>
    db.query(
      'PK = :pk AND begins_with(SK, :prefix)',
      { ':pk': `USER#${giverId}`, ':prefix': 'HISTORY#' },
      { ConsistentRead: true }
    )
  ));
  const history = historyResults.flatMap(result =>
    result.Items.map(item => ({ giverId: item.giverId, recipientId: item.recipientId }))
  );
  const result = generateMatching({
    participantIds,
    exclusions: restrictions.Item?.exclusions || [],
    history
  });

  const now = new Date().toISOString();
  const writes = Object.entries(result.assignments).map(([giverId, recipientId]) => ({
    Put: {
      TableName: process.env.TABLE_NAME,
      Item: {
        PK: `EVENT#${eventId}`,
        SK: `ASSIGNMENT#${giverId}`,
        giverId,
        recipientId,
        createdAt: now
      }
    }
  }));
  for (const [giverId, recipientId] of Object.entries(result.assignments)) {
    writes.push({
      Put: {
        TableName: process.env.TABLE_NAME,
        Item: {
          PK: `USER#${giverId}`,
          SK: `HISTORY#${eventId}`,
          eventId,
          giverId,
          recipientId,
          recordedAt: now
        }
      }
    });
  }
  writes.push({
    Put: {
      TableName: process.env.TABLE_NAME,
      Item: {
        PK: `EVENT#${eventId}`,
        SK: 'DRAW#META',
        status: 'DRAWN',
        generatedAt: now,
        version: 1
      }
    }
  });
  const versionCondition = meta.Item.participantVersion === undefined
    ? 'attribute_not_exists(participantVersion)'
    : 'participantVersion = :version';
  writes.push({
    Update: {
      TableName: process.env.TABLE_NAME,
      Key: eventKey,
      UpdateExpression: 'SET #s = :s, updatedAt = :now, participantVersion = if_not_exists(participantVersion, :version)',
      ConditionExpression: `#s = :open AND ${versionCondition}`,
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: {
        ':s': 'DRAWN',
        ':open': 'OPEN',
        ':now': now,
        ':version': meta.Item.participantVersion ?? participantIds.length
      }
    }
  });

  await db.transact(writes);
  // Privacy guarantee: never return assignment pairs or repeatedPairs to the organizer.
  return {
    status: 'DRAWN',
    participantCount: participantIds.length,
    drawVersion: 1,
    usedHistoricalFallback: result.usedHistoricalFallback,
    repeatedPairCount: result.repeatedPairs.length
  };
});
