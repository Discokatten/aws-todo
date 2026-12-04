# Todo API

Routes:

- POST /todo
- GET /todos
- PATCH /todo/{id}
- DELETE /todo/{id}

Local development uses DynamoDB Local. No AWS account or credentials needed; Docker is required.

## Run locally

Run in separate terminals:

```sh
npm run db:up
npm run db:init
npm run start:local
```

The API is available at `http://localhost:3000`. Data is stored in a Docker volume, so it survives container restarts.
