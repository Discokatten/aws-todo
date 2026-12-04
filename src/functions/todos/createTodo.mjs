import { randomUUID } from 'node:crypto';
import { createTodoRecord } from '../../db/todoRepository.mjs';

const DEFAULT_USER_ID = 'default';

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

    const todo = await createTodoRecord({
      userId: DEFAULT_USER_ID,
      todoId: randomUUID(),
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    });

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        todo,
      }),
    };
  } catch (error) {
    console.error('Error creating todo:', error);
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
