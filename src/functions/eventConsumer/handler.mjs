import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';

const snsClient = new SNSClient('eu-north-1');

export async function lambdaHandler(event) {
  console.log('EventBridge event received:', JSON.stringify(event, null, 2));

  const detail =
    typeof event.detail === 'string'
      ? JSON.parse(event.detail)
      : (event.detail ?? event);
  const topicArn = process.env.TODO_REMINDER_TOPIC_ARN;
  if (!topicArn) {
    throw new Error('TODO_REMINDER_TOPIC_ARN is not configured');
  }

  const command = new PublishCommand({
    TopicArn: topicArn,
    Subject: 'Todo reminder',
    Message: JSON.stringify({
      id: detail.id,
      text: detail.text,
    }),
  });

  const result = await snsClient.send(command);

  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      messageId: result.MessageId,
    }),
  };
}
