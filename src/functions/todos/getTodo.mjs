import { getTodoRecord } from '../../db/todoRepository.mjs';

export async function lambdaHandler(event) {
  try {
    const todoId = event.pathParameters?.id?.trim();
    if (!todoId) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Path-parametern "id" saknas',
        }),
      };
    }

    const todo = await getTodoRecord(todoId);
    if (!todo) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Todo hittades inte',
        }),
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        todo,
      }),
    };
  } catch (error) {
    console.error('Error getting todo:', error);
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
