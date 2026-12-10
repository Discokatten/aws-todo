import {
  createTodoRecord,
  getNextTodoId,
} from '../../db/todoRepository.mjs';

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

    const todoId = await getNextTodoId();
    const todo = await createTodoRecord({
      todoId,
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
