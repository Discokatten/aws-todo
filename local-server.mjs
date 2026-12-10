import http from 'node:http';

const PORT = Number(process.env.PORT || 3000);

process.env.DYNAMODB_ENDPOINT = 'http://127.0.0.1:8000';
process.env.TODOS_TABLE_NAME = 'todo-local-todos';

const [
  { lambdaHandler: createTodoHandler },
  { lambdaHandler: getTodosHandler },
  { lambdaHandler: getTodoHandler },
  { lambdaHandler: updateTodoHandler },
  { lambdaHandler: deleteTodoHandler },
] = await Promise.all([
  import('./src/functions/todos/createTodo.mjs'),
  import('./src/functions/todos/getTodos.mjs'),
  import('./src/functions/todos/getTodo.mjs'),
  import('./src/functions/todos/updateTodo.mjs'),
  import('./src/functions/todos/deleteTodo.mjs'),
]);

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function buildApiEvent(req, rawBody, pathParameters = {}) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const queryStringParameters = {};
  for (const [key, value] of url.searchParams.entries()) {
    queryStringParameters[key] = value;
  }

  return {
    rawPath: url.pathname,
    headers: req.headers,
    queryStringParameters,
    pathParameters,
    body: rawBody || null,
  };
}

function sendLambdaResponse(res, lambdaRes) {
  const statusCode = lambdaRes?.statusCode ?? 200;
  const headers = {
    'Content-Type': 'application/json',
    ...(lambdaRes?.headers ?? {}),
  };
  res.writeHead(statusCode, headers);
  res.end(
    typeof lambdaRes?.body === 'string'
      ? lambdaRes.body
      : JSON.stringify(lambdaRes?.body ?? {}),
  );
}

const server = http.createServer(async (req, res) => {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = url.pathname;
    const rawBody = await readRawBody(req);

    if (method === 'POST' && pathname === '/todo') {
      const result = await createTodoHandler(buildApiEvent(req, rawBody));
      return sendLambdaResponse(res, result);
    }

    if (method === 'GET' && pathname === '/todos') {
      const result = await getTodosHandler(buildApiEvent(req, rawBody));
      return sendLambdaResponse(res, result);
    }

    const todoIdMatch = pathname.match(/^\/todo\/([^/]+)$/);
    if (
      todoIdMatch &&
      (method === 'GET' || method === 'PATCH' || method === 'DELETE')
    ) {
      const id = decodeURIComponent(todoIdMatch[1]);
      const event = buildApiEvent(req, rawBody, { id });
      const result =
        method === 'GET'
          ? await getTodoHandler(event)
          : method === 'PATCH'
            ? await updateTodoHandler(event)
            : await deleteTodoHandler(event);
      return sendLambdaResponse(res, result);
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: 'Route hittades inte' }));
  } catch (error) {
    console.error('Local server error:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Internt fel',
      }),
    );
  }
});

server.listen(PORT, () => {
  console.log(`Kör på http://localhost:${PORT}`);
});
