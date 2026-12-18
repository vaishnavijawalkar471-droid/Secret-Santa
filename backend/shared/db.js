import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
const endpoint = process.env.DYNAMODB_ENDPOINT;
const client = DynamoDBDocumentClient.from(new DynamoDBClient(endpoint ? {
  endpoint,
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' }
} : {}), { marshallOptions: { removeUndefinedValues: true } });
const TableName = process.env.TABLE_NAME;
export const db = {
  get: (Key, extra = {}) => client.send(new GetCommand({ TableName, Key, ...extra })),
  put: (Item, extra = {}) => client.send(new PutCommand({ TableName, Item, ...extra })),
  query: (KeyConditionExpression, ExpressionAttributeValues, extra = {}) => client.send(new QueryCommand({ TableName, KeyConditionExpression, ExpressionAttributeValues, ...extra })),
  update: (Key, UpdateExpression, ExpressionAttributeValues, extra = {}) => client.send(new UpdateCommand({ TableName, Key, UpdateExpression, ExpressionAttributeValues, ...extra })),
  transact: (TransactItems) => client.send(new TransactWriteCommand({ TransactItems }))
};
export const keys = { event: id => ({ PK:`EVENT#${id}`, SK:'META' }), participant: (eventId,userId) => ({ PK:`EVENT#${eventId}`, SK:`PARTICIPANT#${userId}` }), assignment: (eventId,userId) => ({ PK:`EVENT#${eventId}`, SK:`ASSIGNMENT#${userId}` }) };
