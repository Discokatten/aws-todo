import { deleteTodoRecord } from '../../db/todoRepository.mjs';

const DEFAULT_USER_ID = 'default';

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

    const deleted = await deleteTodoRecord(DEFAULT_USER_ID, todoId);
    if (!deleted) {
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
        deletedId: todoId,
      }),
    };
  } catch (error) {
    console.error('Error deleting todo:', error);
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
