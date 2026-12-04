import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE_NAME = process.env.TODOS_TABLE_NAME || 'todo-events-api-dev-todos';

const rawClient = new DynamoDBClient({
  region: process.env.AWS_REGION || 'eu-north-1',
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT,
    credentials: {
      accessKeyId: 'local',
      secretAccessKey: 'local',
    },
  }),
});

const docClient = DynamoDBDocumentClient.from(rawClient, {
  marshallOptions: {
    removeUndefinedValues: true,
    convertEmptyValues: false,
  },
});

export async function createTodoRecord(todo) {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: todo,
    }),
  );
  return todo;
}

export async function listTodosByUser(userId) {
  const res = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: '#userId = :userId',
      ExpressionAttributeNames: { '#userId': 'userId' },
      ExpressionAttributeValues: { ':userId': userId },
    }),
  );
  return res.Items ?? [];
}

export async function getTodoRecord(userId, todoId) {
  const res = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { userId, todoId },
    }),
  );
  return res.Item ?? null;
}

export async function updateTodoRecord(userId, todoId, updates) {
  const setParts = ['#updatedAt = :updatedAt'];
  const names = {
    '#updatedAt': 'updatedAt',
    '#userId': 'userId',
    '#todoId': 'todoId',
  };
  const values = {
    ':updatedAt': new Date().toISOString(),
  };

  if (typeof updates.text === 'string') {
    setParts.push('#text = :text');
    names['#text'] = 'text';
    values[':text'] = updates.text;
  }

  if (typeof updates.completed === 'boolean') {
    setParts.push('#completed = :completed');
    names['#completed'] = 'completed';
    values[':completed'] = updates.completed;
  }

  try {
    const res = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { userId, todoId },
        UpdateExpression: `SET ${setParts.join(', ')}`,
        ConditionExpression:
          'attribute_exists(#userId) AND attribute_exists(#todoId)',
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: 'ALL_NEW',
      }),
    );
    return res.Attributes ?? null;
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      return null;
    }
    throw err;
  }
}

export async function deleteTodoRecord(userId, todoId) {
  try {
    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { userId, todoId },
        ConditionExpression:
          'attribute_exists(#userId) AND attribute_exists(#todoId)',
        ExpressionAttributeNames: {
          '#userId': 'userId',
          '#todoId': 'todoId',
        },
      }),
    );
    return true;
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      return false;
    }
    throw err;
  }
}
