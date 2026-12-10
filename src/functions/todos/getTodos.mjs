import { listTodos } from '../../db/todoRepository.mjs';

export async function lambdaHandler() {
  try {
    const todos = await listTodos();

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
