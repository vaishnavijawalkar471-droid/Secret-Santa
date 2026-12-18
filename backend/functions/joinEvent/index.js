import { db } from '../../shared/db.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const { eventId } = bodyOf(event);
  if (typeof eventId !== 'string' || !eventId.trim()) throw new Error('eventId is required.');

  const key = { PK: `EVENT#${eventId}`, SK: 'META' };
  const eventRecord = await db.get(key, { ConsistentRead: true });
  if (!eventRecord.Item) throw new Error('Event not found.');
  if (eventRecord.Item.status !== 'OPEN') throw new Error('This event is not accepting participants.');

  const now = new Date().toISOString();
  await db.transact([
    {
      Update: {
        TableName: process.env.TABLE_NAME,
        Key: key,
        UpdateExpression: 'SET participantVersion = if_not_exists(participantVersion, :zero) + :one, updatedAt = :now',
        ConditionExpression: '#status = :open',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: { ':open': 'OPEN', ':zero': 0, ':one': 1, ':now': now }
      }
    },
    {
      Put: {
        TableName: process.env.TABLE_NAME,
        Item: {
          PK: `EVENT#${eventId}`,
          SK: `PARTICIPANT#${userId}`,
          eventId,
          userId,
          role: 'PARTICIPANT',
          joinedAt: now
        },
        ConditionExpression: 'attribute_not_exists(PK) AND attribute_not_exists(SK)'
      }
    }
  ]);
  return { eventId, joined: true };
});
