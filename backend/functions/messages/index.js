import { randomUUID } from 'node:crypto';
import { db } from '../../shared/db.js';
import { bodyOf, userIdOf, handlerWrapper } from '../../shared/http.js';

const MAX_MESSAGE_LENGTH = 1000;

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

  if (event.httpMethod === 'POST' || (body.direction && typeof body.text === 'string')) {
    const direction = body.direction;
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_MESSAGE_LENGTH) : '';
    if (!text) throw new Error('Message text is required.');
    if (!['to-recipient', 'from-santa'].includes(direction)) {
      throw new Error('direction must be to-recipient or from-santa.');
    }

    let counterpartyId;
    if (direction === 'to-recipient') {
      const assignment = await db.get(
        { PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${userId}` },
        { ConsistentRead: true }
      );
      if (!assignment.Item) throw new Error('Your assignment is not available yet.');
      counterpartyId = assignment.Item.recipientId;
    } else {
      const assignments = await db.query(
        'PK = :pk AND begins_with(SK, :prefix)',
        { ':pk': `EVENT#${eventId}`, ':prefix': 'ASSIGNMENT#' },
        { ConsistentRead: true }
      );
      const assignment = assignments.Items.find(item => item.recipientId === userId);
      if (!assignment) throw new Error('Your Secret Santa assignment is not available yet.');
      counterpartyId = assignment.giverId;
    }

    const now = new Date().toISOString();
    await db.put({
      PK: `EVENT#${eventId}`,
      SK: `MESSAGE#${now}#${randomUUID()}`,
      eventId,
      senderId: userId,
      recipientId: counterpartyId,
      direction,
      text,
      createdAt: now
    });
    await db.put({
      PK: `EVENT#${eventId}`,
      SK: `NOTIFICATION#${counterpartyId}#${now}#${randomUUID()}`,
      eventId,
      userId: counterpartyId,
      type: 'message',
      title: 'New anonymous message',
      body: 'You received a new anonymous Santa message.',
      read: false,
      createdAt: now
    });

    return { sent: true, createdAt: now };
  }

  const messages = await db.query(
    'PK = :pk AND begins_with(SK, :prefix)',
    { ':pk': `EVENT#${eventId}`, ':prefix': 'MESSAGE#' },
    { ConsistentRead: true }
  );
  const visible = messages.Items.filter(item =>
    item.senderId === userId || item.recipientId === userId
  ).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    messages: visible.map(item => ({
      id: item.SK,
      direction: item.direction,
      text: item.text,
      sender: item.senderId === userId ? 'me' : 'them',
      label: item.senderId === userId
        ? (item.direction === 'to-recipient' ? 'You (Anonymous Santa)' : 'You (Recipient)')
        : (item.direction === 'to-recipient' ? 'Your recipient' : 'Your Secret Santa'),
      createdAt: item.createdAt
    }))
  };
});
