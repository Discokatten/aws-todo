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
const DEFAULT_USER_ID = 'default';
const COUNTER_USER_ID = '__todo_counters__';

function withTodoId(todo) {
  const publicTodo = { ...todo };
  delete publicTodo.userId;
  return { ...publicTodo, id: todo.todoId };
}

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
  const record = { ...todo, userId: DEFAULT_USER_ID };
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: record,
    }),
  );
  return withTodoId(record);
}

export async function getNextTodoId() {
  const key = { userId: COUNTER_USER_ID, todoId: DEFAULT_USER_ID };
  const res = await docClient.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: key,
      UpdateExpression: 'ADD #value :one',
      ExpressionAttributeNames: { '#value': 'value' },
      ExpressionAttributeValues: { ':one': 1 },
      ReturnValues: 'UPDATED_NEW',
    }),
  );

  const nextId = res.Attributes?.value;
  if (typeof nextId !== 'number') {
    throw new Error('Could not generate the next todo ID');
  }

  return String(nextId);
}

export async function listTodos() {
  const res = await docClient.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: '#userId = :userId',
      ExpressionAttributeNames: { '#userId': 'userId' },
      ExpressionAttributeValues: { ':userId': DEFAULT_USER_ID },
    }),
  );
  return (res.Items ?? []).map(withTodoId);
}

export async function getTodoRecord(todoId) {
  const res = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { userId: DEFAULT_USER_ID, todoId },
    }),
  );
  return res.Item ? withTodoId(res.Item) : null;
}

export async function updateTodoRecord(todoId, updates) {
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
        Key: { userId: DEFAULT_USER_ID, todoId },
        UpdateExpression: `SET ${setParts.join(', ')}`,
        ConditionExpression:
          'attribute_exists(#userId) AND attribute_exists(#todoId)',
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: 'ALL_NEW',
      }),
    );
    return res.Attributes ? withTodoId(res.Attributes) : null;
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      return null;
    }
    throw err;
  }
}

export async function deleteTodoRecord(todoId) {
  try {
    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { userId: DEFAULT_USER_ID, todoId },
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
