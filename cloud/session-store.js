const { GetItemCommand, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const { gzipSync, gunzipSync } = require('node:zlib');

const maxSnapshotBytes = 12 * 1024;

exports.createSessionStore = function (client, tableName) {
  if (!tableName) throw new Error('Missing SHOPLEDGER_DEMO_TABLE');

  return {
    async read(id) {
      const { Item } = await client.send(new GetItemCommand({
        TableName: tableName,
        Key: { id: { S: id } },
        ConsistentRead: true
      }));
      if (!Item) return undefined;
      return {
        version: Number(Item.version.N),
        expiresAt: Number(Item.expiresAt.N),
        data: JSON.parse(gunzipSync(Item.snapshot.B, { maxOutputLength: 256 * 1024 }).toString('utf8'))
      };
    },

    async save(id, session, previousVersion, now) {
      const json = JSON.stringify(session.data);
      const snapshot = gzipSync(json);
      if (Buffer.byteLength(json) > 256 * 1024 || snapshot.length > maxSnapshotBytes) return 'limit';
      const condition = previousVersion == null
        ? { ConditionExpression: 'attribute_not_exists(id)' }
        : {
            ConditionExpression: 'version = :previousVersion AND expiresAt > :now',
            ExpressionAttributeValues: {
              ':previousVersion': { N: String(previousVersion) },
              ':now': { N: String(now) }
            }
          };

      try {
        await client.send(new PutItemCommand({
          TableName: tableName,
          Item: {
            id: { S: id },
            version: { N: String(session.version) },
            expiresAt: { N: String(session.expiresAt) },
            snapshot: { B: snapshot }
          },
          ...condition
        }));
        return 'saved';
      } catch (error) {
        if (error.name === 'ConditionalCheckFailedException') return 'conflict';
        throw error;
      }
    }
  };
};
