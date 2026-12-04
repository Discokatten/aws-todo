import {
  EventBridgeClient,
  PutEventsCommand,
} from '@aws-sdk/client-eventbridge';
import { createTodoRecord } from '../../db/todoRepository.mjs';

const DEFAULT_USER_ID = 'default';
let nextTodoId = 1;

const ebClient = new EventBridgeClient({
  region: process.env.AWS_REGION || 'eu-north-1',
});

export async function lambdaHandler(event) {
  try {
    const body =
      typeof event.body === 'string'
        ? JSON.parse(event.body || '{}')
        : (event.body ?? {});

    const text = String(body.text ?? '').trim();
    if (!text) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Fältet "text" krävs',
        }),
      };
    }

    const todoId = String(nextTodoId++);
    const todo = await createTodoRecord({
      userId: DEFAULT_USER_ID,
      todoId,
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    });

    const response = await ebClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Time: new Date(),
            Source: 'todo.service',
            DetailType: 'Todo',
            Detail: JSON.stringify({
              id: todo.todoId,
              text: todo.text,
            }),
            EventBusName: 'default',
          },
        ],
      }),
    );

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        todo,
        eventId: response.Entries?.[0]?.EventId,
      }),
    };
  } catch (error) {
    console.error('Error in eventProducer:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Internt fel',
      }),
    };
  }
}
