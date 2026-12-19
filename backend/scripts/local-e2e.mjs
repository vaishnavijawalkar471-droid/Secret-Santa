import assert from 'node:assert/strict';

if (!process.env.DYNAMODB_ENDPOINT || !process.env.TABLE_NAME) {
  throw new Error('Set DYNAMODB_ENDPOINT and TABLE_NAME to a disposable local DynamoDB table.');
}

const endpointUrl = new URL(process.env.DYNAMODB_ENDPOINT);
if (!['127.0.0.1', 'localhost', 'host.docker.internal'].includes(endpointUrl.hostname)) {
  throw new Error('Local integration tests only allow localhost DynamoDB endpoints.');
}
const { CreateTableCommand, DescribeTableCommand, DynamoDBClient } = await import('@aws-sdk/client-dynamodb');
const localClient = new DynamoDBClient({
  endpoint: process.env.DYNAMODB_ENDPOINT,
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' }
});
try {
  await localClient.send(new DescribeTableCommand({ TableName: process.env.TABLE_NAME }));
} catch (error) {
  if (error.name !== 'ResourceNotFoundException') throw error;
  await localClient.send(new CreateTableCommand({
    TableName: process.env.TABLE_NAME,
    AttributeDefinitions: [
      { AttributeName: 'PK', AttributeType: 'S' },
      { AttributeName: 'SK', AttributeType: 'S' }
    ],
    KeySchema: [
      { AttributeName: 'PK', KeyType: 'HASH' },
      { AttributeName: 'SK', KeyType: 'RANGE' }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  }));
}

const [{ db }, { handler: createEvent }, { handler: joinEvent }, { handler: saveWishlist },
  { handler: saveRestrictions }, { handler: generateDraw }, { handler: getAssignment },
  { handler: handleDropout }, { handler: updateGiftStatus }, { handler: getGiftSuggestions },
  { handler: messages }, { handler: notifications }] = await Promise.all([
  import('../shared/db.js'),
  import('../functions/createEvent/index.js'),
  import('../functions/joinEvent/index.js'),
  import('../functions/saveWishlist/index.js'),
  import('../functions/saveRestrictions/index.js'),
  import('../functions/generateDraw/index.js'),
  import('../functions/getAssignment/index.js'),
  import('../functions/handleDropout/index.js'),
  import('../functions/updateGiftStatus/index.js'),
  import('../functions/getGiftSuggestions/index.js'),
  import('../functions/messages/index.js'),
  import('../functions/notifications/index.js')
]);

const apiEvent = (sub, body = {}, pathParameters = {}) => ({
  body: JSON.stringify(body),
  pathParameters,
  requestContext: { authorizer: { claims: { sub } } }
});
const call = async (handler, sub, body, pathParameters) => {
  const response = await handler(apiEvent(sub, body, pathParameters));
  return { status: response.statusCode, body: JSON.parse(response.body) };
};
const requireStatus = (actual, expected, label) => {
  assert.equal(actual.status, expected, `${label}: ${JSON.stringify(actual.body)}`);
};

const eventResult = await call(createEvent, 'organizer', {
  name: 'Local integration event',
  budget: 1800,
  currency: 'INR',
  exchangeDate: '2026-12-24'
});
requireStatus(eventResult, 200, 'createEvent');
const eventId = eventResult.body.eventId;
assert.ok(eventId);
assert.ok((await db.get({ PK: `EVENT#${eventId}`, SK: 'META' })).Item);
assert.ok((await db.get({ PK: `EVENT#${eventId}`, SK: 'PARTICIPANT#organizer' })).Item);
const members = ['alice', 'bob', 'carol'];
for (const userId of members) {
  requireStatus(await call(joinEvent, userId, { eventId }), 200, `joinEvent ${userId}`);
}
requireStatus(await call(joinEvent, 'alice', { eventId }), 409, 'duplicate join');
const participantIds = ['organizer', ...members];
const participantRecords = await db.query(
  'PK = :pk AND begins_with(SK, :prefix)',
  { ':pk': `EVENT#${eventId}`, ':prefix': 'PARTICIPANT#' }
);
assert.equal(participantRecords.Items.length, participantIds.length);

for (const [index, userId] of participantIds.entries()) {
  requireStatus(await call(saveWishlist, userId, {
    eventId,
    items: [{ title: index === 1 ? 'mystery book' : 'reading lamp' }]
  }, { eventId }), 200, `saveWishlist ${userId}`);
}

requireStatus(await call(saveRestrictions, 'organizer', {
  exclusions: [{ giverId: 'organizer', recipientId: 'alice' }]
}, { eventId }), 200, 'saveRestrictions');

const drawResult = await call(generateDraw, 'organizer', {}, { eventId });
requireStatus(drawResult, 200, 'generateDraw');
assert.equal(drawResult.body.participantCount, participantIds.length);
assert.equal(drawResult.body.drawVersion, 1);
assert.equal(drawResult.body.repeatedPairs, undefined, 'generateDraw must not expose repeatedPairs');
assert.equal(drawResult.body.assignments, undefined, 'generateDraw must not expose assignments');

const assignmentResult = await db.query(
  'PK = :pk AND begins_with(SK, :prefix)',
  { ':pk': `EVENT#${eventId}`, ':prefix': 'ASSIGNMENT#' }
);
const assignments = Object.fromEntries(assignmentResult.Items.map(item => [item.giverId, item.recipientId]));
assert.equal(Object.keys(assignments).length, participantIds.length);
assert.equal(new Set(Object.values(assignments)).size, participantIds.length);
for (const [giver, recipient] of Object.entries(assignments)) assert.notEqual(giver, recipient);
assert.notEqual(assignments.organizer, 'alice');

requireStatus(await call(generateDraw, 'organizer', {}, { eventId }), 400, 'duplicate draw');
const assignmentsAfterDuplicate = await db.query(
  'PK = :pk AND begins_with(SK, :prefix)',
  { ':pk': `EVENT#${eventId}`, ':prefix': 'ASSIGNMENT#' }
);
assert.equal(assignmentsAfterDuplicate.Items.length, participantIds.length);
assert.equal((await db.get({ PK: `EVENT#${eventId}`, SK: 'DRAW#META' })).Item.status, 'DRAWN');
const ownAssignment = await call(getAssignment, 'alice', {}, { eventId });
requireStatus(ownAssignment, 200, 'getAssignment');
assert.equal(ownAssignment.body.recipient.userId, assignments.alice);
const aliceRecipient = assignments.alice;
requireStatus(await call(messages, 'alice', {
  eventId,
  direction: 'to-recipient',
  text: 'Do you prefer practical or sentimental gifts?'
}, { eventId }), 200, 'send anonymous message');
const aliceMessages = await call(messages, 'alice', {}, { eventId });
requireStatus(aliceMessages, 200, 'read anonymous messages');
assert.equal(aliceMessages.body.messages.length, 1);
assert.equal(aliceMessages.body.messages[0].text, 'Do you prefer practical or sentimental gifts?');
const recipientNotifications = await call(notifications, aliceRecipient, {}, { eventId });
requireStatus(recipientNotifications, 200, 'read anonymous message notification');
assert.ok(recipientNotifications.body.notifications.length >= 1);
const spoofedAssignment = await call(getAssignment, 'alice', {
  eventId,
  userId: 'bob'
}, { eventId });
requireStatus(spoofedAssignment, 200, 'spoofed assignment request');
assert.equal(spoofedAssignment.body.recipient.userId, assignments.alice);
requireStatus(await call(getAssignment, 'outsider', {}, { eventId }), 403, 'non-participant assignment');

const suggestionResult = await call(getGiftSuggestions, 'alice', { budget: 1800 }, { eventId });
requireStatus(suggestionResult, 200, 'getGiftSuggestions');
assert.equal(suggestionResult.body.recipientId, assignments.alice);
assert.ok(suggestionResult.body.suggestions.every(item => item.price <= suggestionResult.body.budget));

requireStatus(await call(updateGiftStatus, 'alice', { status: 'SHOPPING' }, { eventId }), 200, 'updateGiftStatus');
const statusRecord = await db.get({ PK: `EVENT#${eventId}`, SK: 'GIFTSTATUS#alice' });
assert.equal(statusRecord.Item.status, 'SHOPPING');

const dropoutId = 'carol';
const dropoutResult = await call(handleDropout, 'organizer', { eventId, dropoutId }, { eventId });
requireStatus(dropoutResult, 200, 'handleDropout');
assert.equal(dropoutResult.body.repaired, true);
assert.equal(typeof dropoutResult.body.changedCount, 'number');
assert.equal(dropoutResult.body.remainingCount, participantIds.length - 1);
assert.equal(dropoutResult.body.drawVersion, 2);
assert.equal(dropoutResult.body.changed, undefined, 'handleDropout must never leak assignment pairs');
assert.equal(dropoutResult.body.assignments, undefined, 'handleDropout must never expose assignments');
const postDropoutAssignments = await db.query(
  'PK = :pk AND begins_with(SK, :prefix)',
  { ':pk': `EVENT#${eventId}`, ':prefix': 'ASSIGNMENT#' }
);
const remaining = participantIds.filter(userId => userId !== dropoutId);
const repaired = Object.fromEntries(postDropoutAssignments.Items.map(item => [item.giverId, item.recipientId]));
assert.deepEqual(Object.keys(repaired).sort(), remaining.slice().sort());
assert.equal(new Set(Object.values(repaired)).size, remaining.length);
for (const [giver, recipient] of Object.entries(repaired)) assert.notEqual(giver, recipient);
assert.ok(!Object.values(repaired).includes(dropoutId));
assert.equal((await db.get({ PK: `EVENT#${eventId}`, SK: `PARTICIPANT#${dropoutId}` })).Item, undefined);
assert.equal((await db.get({ PK: `EVENT#${eventId}`, SK: `ASSIGNMENT#${dropoutId}` })).Item, undefined);

const history = await Promise.all(remaining.map(userId => db.get({
  PK: `USER#${userId}`,
  SK: `HISTORY#${eventId}`
})));
assert.ok(history.every((result, index) => result.Item?.recipientId === repaired[remaining[index]]));
assert.equal((await db.get({ PK: `USER#${dropoutId}`, SK: `HISTORY#${eventId}` })).Item, undefined);

const impossibleEvent = await call(createEvent, 'second-organizer', {
  name: 'Impossible draw fixture',
  budget: 100,
  exchangeDate: '2026-12-24'
});
requireStatus(impossibleEvent, 200, 'create impossible-draw fixture');
const impossibleEventId = impossibleEvent.body.eventId;
requireStatus(await call(joinEvent, 'only-other-member', { eventId: impossibleEventId }), 200, 'join impossible-draw fixture');
requireStatus(await call(saveRestrictions, 'second-organizer', {
  eventId: impossibleEventId,
  exclusions: [
    { giverId: 'second-organizer', recipientId: 'only-other-member' },
    { giverId: 'only-other-member', recipientId: 'second-organizer' }
  ]
}, { eventId: impossibleEventId }), 200, 'save impossible restrictions');
requireStatus(await call(generateDraw, 'second-organizer', {
  eventId: impossibleEventId
}, { eventId: impossibleEventId }), 400, 'impossible draw');
assert.equal((await db.get({ PK: `EVENT#${impossibleEventId}`, SK: 'META' })).Item.status, 'OPEN');
assert.equal((await db.get({ PK: `EVENT#${impossibleEventId}`, SK: 'DRAW#META' })).Item, undefined);
assert.equal((await db.query('PK = :pk AND begins_with(SK, :prefix)', {
  ':pk': `EVENT#${impossibleEventId}`,
  ':prefix': 'ASSIGNMENT#'
})).Items.length, 0);

const raceEvent = await call(createEvent, 'race-organizer', {
  name: 'Concurrent join and draw fixture',
  budget: 100,
  exchangeDate: '2026-12-24'
});
requireStatus(raceEvent, 200, 'create concurrent fixture');
const raceEventId = raceEvent.body.eventId;
requireStatus(await call(joinEvent, 'race-member', { eventId: raceEventId }), 200, 'join concurrent fixture');
const [raceDrawResult, lateJoinResult] = await Promise.all([
  call(generateDraw, 'race-organizer', { eventId: raceEventId }, { eventId: raceEventId }),
  call(joinEvent, 'late-member', { eventId: raceEventId })
]);
assert.ok([200, 409].includes(raceDrawResult.status), `concurrent draw: ${JSON.stringify(raceDrawResult.body)}`);
assert.ok([200, 409].includes(lateJoinResult.status), `concurrent join: ${JSON.stringify(lateJoinResult.body)}`);
const raceMembers = await db.query(
  'PK = :pk AND begins_with(SK, :prefix)',
  { ':pk': `EVENT#${raceEventId}`, ':prefix': 'PARTICIPANT#' },
  { ConsistentRead: true }
);
let raceAssignments = await db.query(
  'PK = :pk AND begins_with(SK, :prefix)',
  { ':pk': `EVENT#${raceEventId}`, ':prefix': 'ASSIGNMENT#' },
  { ConsistentRead: true }
);
let raceMeta = (await db.get({ PK: `EVENT#${raceEventId}`, SK: 'META' }, { ConsistentRead: true })).Item;
if (raceMeta.status === 'OPEN') {
  assert.equal(raceDrawResult.status, 409);
  assert.equal(raceAssignments.Items.length, 0);
  requireStatus(await call(generateDraw, 'race-organizer', {
    eventId: raceEventId
  }, { eventId: raceEventId }), 200, 'retry draw after join race');
  raceAssignments = await db.query(
    'PK = :pk AND begins_with(SK, :prefix)',
    { ':pk': `EVENT#${raceEventId}`, ':prefix': 'ASSIGNMENT#' },
    { ConsistentRead: true }
  );
  raceMeta = (await db.get({ PK: `EVENT#${raceEventId}`, SK: 'META' }, { ConsistentRead: true })).Item;
}
assert.equal(raceMeta.status, 'DRAWN');
assert.equal(raceAssignments.Items.length, raceMembers.Items.length);
assert.equal(new Set(raceAssignments.Items.map(item => item.recipientId)).size, raceMembers.Items.length);

const missingEvent = await call(joinEvent, 'new-user', { eventId: 'does-not-exist' });
requireStatus(missingEvent, 404, 'joinEvent missing event');
const malformedWishlist = await call(saveWishlist, 'alice', { eventId, items: [null] }, { eventId });
requireStatus(malformedWishlist, 400, 'invalid wishlist item');
requireStatus(await call(saveWishlist, 'outsider', { eventId, items: [] }, { eventId }), 403, 'non-participant wishlist');
requireStatus(await call(saveRestrictions, 'outsider', {
  eventId,
  exclusions: []
}, { eventId }), 403, 'non-organizer restrictions');
requireStatus(await call(generateDraw, 'outsider', { eventId }, { eventId }), 403, 'non-organizer draw');
requireStatus(await call(handleDropout, 'outsider', { eventId, dropoutId: 'alice' }, { eventId }), 403, 'non-organizer dropout');
requireStatus(await call(updateGiftStatus, 'outsider', {
  eventId,
  status: 'SHOPPING'
}, { eventId }), 403, 'non-participant gift status');
requireStatus(await call(getGiftSuggestions, 'outsider', { eventId }, { eventId }), 400, 'unassigned gift suggestions');

const missingRequiredFields = [
  ['createEvent', createEvent],
  ['joinEvent', joinEvent],
  ['saveWishlist', saveWishlist],
  ['saveRestrictions', saveRestrictions],
  ['generateDraw', generateDraw],
  ['getAssignment', getAssignment],
  ['handleDropout', handleDropout],
  ['updateGiftStatus', updateGiftStatus],
  ['getGiftSuggestions', getGiftSuggestions]
];
for (const [name, handler] of missingRequiredFields) {
  const result = await handler(apiEvent('test-user'));
  assert.equal(result.statusCode, 400, `${name} missing fields: ${result.body}`);
}

for (const [name, handler] of missingRequiredFields) {
  const result = await handler({ body: '{}', requestContext: {} });
  assert.equal(result.statusCode, 401, `${name} unauthorized: ${result.body}`);
}

requireStatus(await call(createEvent, 'organizer', {
  name: 'Invalid budget',
  budget: -1,
  exchangeDate: '2026-12-24'
}), 400, 'invalid event budget');
requireStatus(await call(joinEvent, 'new-user', { eventId: 7 }), 400, 'invalid eventId type');
requireStatus(await call(saveRestrictions, 'organizer', {
  eventId,
  exclusions: [{ giverId: 'alice', recipientId: 'not-a-participant' }]
}, { eventId }), 400, 'invalid exclusion member');
requireStatus(await call(generateDraw, 'organizer', { eventId: 'different-event' }, { eventId }), 400, 'mismatched draw eventId');
requireStatus(await call(getAssignment, 'alice', {}, { eventId: '' }), 400, 'missing assignment eventId');
requireStatus(await call(handleDropout, 'organizer', { eventId, dropoutId: 'not-a-participant' }, { eventId }), 400, 'invalid dropout participant');
requireStatus(await call(updateGiftStatus, 'alice', { eventId, status: 'INVALID' }, { eventId }), 400, 'invalid gift status');
requireStatus(await call(getGiftSuggestions, 'alice', { eventId, budget: 0 }, { eventId }), 400, 'invalid gift budget');

const originalTransact = db.transact;
db.transact = async () => {
  const error = new Error('simulated local database failure');
  error.code = 'ECONNREFUSED';
  throw error;
};
const failedCreate = await call(createEvent, 'organizer', {
  name: 'Database failure test',
  budget: 100,
  exchangeDate: '2026-12-24'
});
requireStatus(failedCreate, 500, 'database failure');
assert.equal(failedCreate.body.message, 'Internal server error');
db.transact = originalTransact;

console.log(`Local DynamoDB integration passed for event ${eventId}; all nine handlers exercised.`);
