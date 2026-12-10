# Todo API

Routes:

- POST /todo
- GET /todos
- GET /todo/{id}
- PATCH /todo/{id}
- DELETE /todo/{id}

Todo IDs are assigned as the next number after the highest existing ID when a todo is created.
The API uses one shared todo list; user IDs are not part of the API.

Local development uses DynamoDB Local. No AWS account or credentials needed; Docker is required.

## EventBridge demo

After deploying to AWS, `POST /todo/events` creates a todo and publishes a `Todo` event.
An EventBridge rule invokes the consumer, which publishes the todo ID and text to the
stack's SNS reminder topic. Subscribe an endpoint to that topic in AWS to receive messages.
This event flow requires AWS and is not available from the local CRUD server.

## Run locally

Run in separate terminals:

```sh
npm run db:up
npm run db:init
npm run start:local
```

The API is available at `http://localhost:3000`. Data is stored in a Docker volume, so it survives container restarts.
