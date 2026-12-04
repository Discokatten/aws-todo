import { updateTodoRecord } from '../../db/todoRepository.mjs';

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

    const body =
      typeof event.body === 'string'
        ? JSON.parse(event.body || '{}')
        : (event.body ?? {});

    const updates = {};

    if (body.text !== undefined) {
      const trimmedText = String(body.text).trim();
      if (!trimmedText) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            success: false,
            error: 'Fältet "text" får inte vara tomt',
          }),
        };
      }
      updates.text = trimmedText;
    }

    if (body.completed !== undefined) {
      if (typeof body.completed !== 'boolean') {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            success: false,
            error: 'Fältet "completed" måste vara en boolean',
          }),
        };
      }
      updates.completed = body.completed;
    }

    if (Object.keys(updates).length === 0) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Ange minst ett fält att uppdatera ("text" eller "completed")',
        }),
      };
    }

    const updated = await updateTodoRecord(DEFAULT_USER_ID, todoId, updates);
    if (!updated) {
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
        todo: updated,
      }),
    };
  } catch (error) {
    console.error('Error updating todo:', error);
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
