import { listTodosByUser } from '../../db/todoRepository.mjs';

const DEFAULT_USER_ID = 'default';

export async function lambdaHandler() {
  try {
    const todos = await listTodosByUser(DEFAULT_USER_ID);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        todos,
      }),
    };
  } catch (error) {
    console.error('Error listing todos:', error);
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
