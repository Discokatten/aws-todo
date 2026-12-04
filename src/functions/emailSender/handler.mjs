import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';

const snsClient = new SNSClient({
  region: 'eu-north-1',
});

const TOPIC_ARN = 'arn:aws:sns:eu-north-1:977778967223:send-reminder-dev';

function extractTodoPayload(event) {
  const snsMessage = event?.Records?.[0]?.Sns?.Message;
  if (typeof snsMessage === 'string') {
    try {
      return JSON.parse(snsMessage);
    } catch {
      return { text: snsMessage };
    }
  }
  return event ?? {};
}

export async function lambdaHandler(event) {
  console.log('Reminder triggered with event:', JSON.stringify(event, null, 2));

  const todo = extractTodoPayload(event);

  const command = new PublishCommand({
    TopicArn: TOPIC_ARN,
    Subject: 'Stop being lazy',
    Message: `Reminder: Do this shit -> "${todo.text ?? ''}" (ID: ${todo.id ?? 'unknown'})`,
  });

  const response = await snsClient.send(command);
  console.log('Notification sent, MessageId:', response.MessageId);

  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      messageId: response.MessageId,
    }),
  };
}
