const {
  SchedulerClient,
  CreateScheduleCommand,
} = require('@aws-sdk/client-scheduler');

export async function lambdaHandler(event) {
  try {
    const schedulerClient = new SchedulerClient({ region: 'eu-north-1' });
    const todo =
      typeof event.body === 'string' ? JSON.parse(event.body) : event.body;

    // Calculate time 1 hour from now in ISO format (e.g., YYYY-MM-DDTHH:mm:ssZ)
    const fireTime = new Date(Date.now());
    // const fireTime = new Date(Date.now() + 60 * 60 * 1000);
    const scheduleTime = fireTime.toISOString().replace(/\.\d{3}Z$/, 'Z');

    const scheduleName = `todo-reminder-${todo.id}-${Date.now()}`;

    const input = {
      Name: scheduleName,
      ScheduleExpression: `at(${scheduleTime})`,
      FlexibleTimeWindow: { Mode: 'OFF' },
      Target: {
        Arn: 'arn:aws:sns:eu-north-1:977778967223:send-reminder',
        RoleArn:
          'arn:aws:iam::Yarn:aws:iam::977778967223:role/EventAssumeRoleOUR_ACCOUNT_ID:role/YourSchedulerExecutionRole',
        Input: JSON.stringify(todo),
      },
      ActionAfterCompletion: 'DELETE',
    };

    const command = new CreateScheduleCommand(input);
    await schedulerClient.send(command);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        message: `Todo added and email reminder scheduled for 1 hour later.`,
      }),
    };
  } catch (error) {
    console.error('Error scheduling reminder:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ success: false, error: error.message }),
    };
  }
}
