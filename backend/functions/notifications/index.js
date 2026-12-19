import { db } from '../../shared/db.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const eventId = event.pathParameters?.eventId || body.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) throw new Error('eventId is required.');

  const participant = await db.get(
    { PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${userId}` },
    { ConsistentRead: true }
  );
  if (!participant.Item) throw new Error('Forbidden: participant only.');

  const result = await db.query(
    'PK = :pk AND begins_with(SK, :prefix)',
    { ':pk': `EVENT#${eventId}`, ':prefix': `NOTIFICATION#${userId}#` },
    { ConsistentRead: true }
  );

  return {
    notifications: result.Items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(item => ({
      id: item.SK,
      type: item.type,
      title: item.title,
      body: item.body,
      read: Boolean(item.read),
      createdAt: item.createdAt,
      to: item.to || '/messages'
    }))
  };
});
