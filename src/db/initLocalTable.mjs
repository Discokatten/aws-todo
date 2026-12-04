import {
  CreateTableCommand,
  DynamoDBClient,
  ListTablesCommand,
} from '@aws-sdk/client-dynamodb';

const TABLE_NAME = 'todo-local-todos';
const client = new DynamoDBClient({
  endpoint: 'http://127.0.0.1:8000',
  region: 'eu-north-1',
  credentials: {
    accessKeyId: 'local',
    secretAccessKey: 'local',
  },
});

const { TableNames = [] } = await client.send(new ListTablesCommand({}));
if (TableNames.includes(TABLE_NAME)) {
  console.log(`Table ${TABLE_NAME} already exists.`);
} else {
  await client.send(
    new CreateTableCommand({
      TableName: TABLE_NAME,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'userId', AttributeType: 'S' },
        { AttributeName: 'todoId', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'todoId', KeyType: 'RANGE' },
      ],
    }),
  );
  console.log(`Created table ${TABLE_NAME}.`);
}
