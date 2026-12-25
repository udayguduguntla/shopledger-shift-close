const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { createHandler } = require('./handler');
const { createSessionStore } = require('./session-store');

exports.handler = createHandler(createSessionStore(
  new DynamoDBClient({ maxAttempts: 2 }),
  process.env.SHOPLEDGER_DEMO_TABLE
));
