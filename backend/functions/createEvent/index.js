import { randomUUID } from 'node:crypto';
import { db } from '../../shared/db.js';
import { bodyOf, cityFromBody, displayNameFromEvent, userIdOf, handlerWrapper } from '../../shared/http.js';

export const handler = handlerWrapper(async event => {
  const userId = userIdOf(event);
  const body = bodyOf(event);
  const budget = Number(body.budget);
  const exchangeDate = new Date(`${body.exchangeDate}T00:00:00.000Z`);
  if (
    typeof body.name !== 'string' || !body.name.trim() ||
    !Number.isFinite(budget) || budget <= 0 ||
    Number.isNaN(exchangeDate.valueOf()) ||
    exchangeDate.toISOString().slice(0, 10) !== body.exchangeDate
  ) {
    throw new Error('name, positive budget and a valid exchangeDate (YYYY-MM-DD) are required.');
  }

  const eventId = randomUUID();
  const now = new Date().toISOString();
  const displayName = displayNameFromEvent(event, body);
  const city = cityFromBody(body);

  await db.transact([
    {
      Put: {
        TableName: process.env.TABLE_NAME,
        Item: {
          PK: `EVENT#${eventId}`,
          SK: 'META',
          eventId,
          name: body.name.trim(),
          budget,
          currency: body.currency || 'INR',
          exchangeDate: body.exchangeDate,
          organizerId: userId,
          status: 'OPEN',
          participantVersion: 1,
          createdAt: now
        }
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
          ...(displayName ? { displayName } : {}),
          ...(city ? { city } : {}),
          role: 'ORGANIZER',
          joinedAt: now
        }
      }
    }
  ]);
  return { eventId, status: 'OPEN' };
});
