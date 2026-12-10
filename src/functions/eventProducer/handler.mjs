import {
  EventBridgeClient,
  PutEventsCommand,
} from '@aws-sdk/client-eventbridge';
import {
  createTodoRecord,
  getNextTodoId,
} from '../../db/todoRepository.mjs';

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

    const todoId = await getNextTodoId();
    const todo = await createTodoRecord({
      todoId,
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    });

    const eventBusName = process.env.EVENT_BUS_NAME;
    if (!eventBusName) {
      throw new Error('EVENT_BUS_NAME is not configured');
    }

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
            EventBusName: eventBusName,
          },
        ],
      }),
    );
    const eventEntry = response.Entries?.[0];
    if (response.FailedEntryCount || !eventEntry?.EventId) {
      throw new Error(
        `EventBridge failed to publish the todo event: ${eventEntry?.ErrorMessage ?? 'unknown error'}`,
      );
    }

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        todo,
        eventId: eventEntry.EventId,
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
