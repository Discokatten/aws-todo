import { PublishCommand, SNSClient } from '@aws-sdk/client-sns';

const snsClient = new SNSClient('eu-north-1');

const TOPIC_ARN = 'arn:aws:sns:eu-north-1:977778967223:send-reminder-dev';

export async function lambdaHandler(event) {
  console.log('EventBridge event received:', JSON.stringify(event, null, 2));

  const detail =
    typeof event.detail === 'string'
      ? JSON.parse(event.detail)
      : (event.detail ?? event);

  const command = new PublishCommand({
    TopicArn: TOPIC_ARN,
    Subject: 'Todo reminder',
    Message: JSON.stringify({
      id: detail.id,
      userId: detail.userId,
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
