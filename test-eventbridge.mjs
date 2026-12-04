const fakeEventBridgeEvent = {
  version: '0',
  id: 'local-event-1',
  'detail-type': 'Todo',
  source: 'todo.service',
  time: new Date().toISOString(),
  region: 'eu-north-1',
  detail: {
    id: '1',
    text: 'Handla kaffe',
  },
};

console.log(
  'Simulerat EventBridge-event:',
  JSON.stringify(fakeEventBridgeEvent, null, 2),
);
