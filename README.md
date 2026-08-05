# TicketDesk

Internal support ticket / issue-management system. Reference (trainer
answer-key) implementation: three roles (Admin, Agent, Requester), an
enforced ticket workflow, real-time chat, file attachments, in-app
notifications, and full observability.

> **This is the `student-start` branch.** 30 specific pieces of logic have
> been deliberately removed and replaced with `TODO(STUDENT)` stubs for
> workshop students to complete live - see
> `TicketDesk_Student_TODO_Worksheet.md` at the repo root for the full
> checklist. Everything not on that list (chat, uploads, notifications,
> logging, security middleware, Swagger, tests, Docker) is fully intact and
> working. The finished reference implementation lives on `main`.
>
> Ports are deliberately different from `main` (backend `6050`, frontend
> `5174`) so a trainer can run both branches side by side.

## Architecture

```
                        ┌─────────────────────────┐
                        │        Frontend         │
                        │  React + Vite (SPA)     │
                        │  AuthContext/TicketCtx  │
                        │  services/* (axios)     │
                        │  socketClient.js        │
                        └───────────┬─────────────┘
                        REST (JWT)  │  Socket.io (JWT handshake)
                                    ▼
                        ┌─────────────────────────┐
                        │        Backend          │
                        │  routes -> controllers  │
                        │       -> services        │
                        │       -> models          │
                        │  middlewares/permit.js   │◄── permission matrix
                        │  utils/ticketStateMachine│◄── workflow rules
                        │  sockets/ (chat + notif) │
                        └───────────┬─────────────┘
                                    │ Mongoose
                                    ▼
                        ┌─────────────────────────┐
                        │        MongoDB           │
                        │ Users, Categories,        │
                        │ Tickets, Comments,        │
                        │ ActivityLog, ChatMessage, │
                        │ Notifications             │
                        └─────────────────────────┘
```

Layering is strict: route files declare endpoints + middleware chains only;
controllers translate HTTP <-> service calls; services hold all business
logic; models are Mongoose schemas. No Axios call exists outside
`frontend/src/services/`, and no business logic exists inside any Express
route file.

## Tech stack

Node.js/Express, MongoDB/Mongoose, Socket.io, Multer (storage-adapter
pattern), Winston + Morgan, express-validator, helmet + express-rate-limit,
swagger-jsdoc/swagger-ui-express, Jest + Supertest, Docker, React + Vite +
Axios + socket.io-client.

## Auth model

- JWT **access token** (short-lived, `JWT_EXPIRES_IN`, default 15m) sent as
  `Authorization: Bearer <token>` on every request and the Socket.io
  handshake.
- JWT **refresh token** (long-lived, `JWT_REFRESH_EXPIRES_IN`, default 7d),
  exchanged via `POST /api/auth/refresh`. Rotated on every use - the
  presented token is invalidated immediately and a new one issued. Its hash
  (SHA-256, not bcrypt - see comment in `authService.js` for why) is stored
  on the user so it can be revoked.
- **Account lockout**: 5 consecutive failed login attempts for the same
  account locks it for `ACCOUNT_LOCK_DURATION_MINUTES` (423 response),
  independent of the IP-based rate limiter on the login route.
- There is no self-service registration endpoint - accounts are seeded (see
  below).

## Local setup (no Docker)

Requires Node 18+ and a running MongoDB instance.

```bash
# Backend
cd backend
cp .env.example .env        # adjust MONGO_URI/PORT if needed
npm install
npm run seed                # creates one Admin/Agent/Requester + categories
npm run dev                 # http://localhost:6050 (see .env PORT)

# Frontend (separate terminal)
cd frontend
cp .env.example .env        # point VITE_API_BASE_URL/VITE_SOCKET_URL at the backend port above
npm install
npm run dev                 # http://localhost:5174
```

Seeded demo accounts (password for all: `Password123!`):

| Role      | Email                      |
| --------- | -------------------------- |
| Admin     | admin@ticketdesk.local     |
| Agent     | agent@ticketdesk.local     |
| Requester | requester@ticketdesk.local |

## Docker

```bash
docker-compose up --build
```

Brings up `mongo` (named volume), `backend` (port 5000, uploads/logs on
named volumes), and `frontend` (served statically on port 4173). Seed the
database once the stack is up:

```bash
docker-compose exec backend npm run seed
```

## Tests

```bash
cd backend
npm test
```

Runs against an in-memory MongoDB (`mongodb-memory-server`) - no manual DB
setup required. Covers:

- **Unit**: every legal/illegal ticket workflow transition per role
  (`tests/unit/ticketStateMachine.test.js`), and a table-driven pass over
  every cell of the permission matrix (`tests/unit/ticketPermissions.test.js`).
- **Integration** (Supertest against the real HTTP app): login flow
  including account lockout and refresh-token rotation
  (`tests/integration/auth.test.js`); create-ticket flow and the full
  Open -> Assigned -> InProgress -> Resolved -> Closed -> Reopened workflow
  via actual endpoints (`tests/integration/tickets.test.js`).

The IP-based auth rate limiter is disabled under `NODE_ENV=test` so test
bursts (e.g. the lockout test) aren't themselves rate-limited; verify rate
limiting manually (see below) or via Postman.

## API documentation

Swagger UI: `http://localhost:<PORT>/api-docs` (e.g.
`http://localhost:6050/api-docs` for the local-dev default on this branch). Every route
carries OpenAPI JSDoc annotations kept next to the route definition.

## Postman collection

Import `postman/TicketDesk.postman_collection.json`. It ships with a
`baseUrl` collection variable (defaults to the local-dev port) and needs no
manual token handling: running **Auth > Login** (or the whole collection
top-to-bottom via Collection Runner) populates `accessToken`/`refreshToken`
automatically, and downstream requests inherit the Bearer token from the
collection-level auth config. Requests are grouped into Auth, Reference
Data (categories/agents), Tickets, Comments, Attachments, Chat,
Notifications, Dashboard, and Health.

## Manually verifying rate limiting / security middleware

```bash
# Hit login 6+ times in a row - the 6th response should be 429
for i in $(seq 1 6); do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:6050/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"nobody@example.com","password":"wrong"}'
done
```

`helmet` security headers and the centralized error handler are active on
every response - inspect response headers or trigger a 500 in a dev build to
confirm stack traces are present only outside `NODE_ENV=production`.

## Endpoints not in the original spec, added out of necessity

Three read-only endpoints exist beyond the initial endpoint list because
the frontend cannot function without them: `GET /api/categories` (populate
the ticket-creation form), `GET /api/tickets/:id/activity` (the ticket
detail page's activity panel), and `GET /api/users?role=Agent` (Admin-only,
used to populate the "assign to agent" dropdown). All three are documented
in Swagger and covered by the Postman collection.

## Folder structure

```
ticketdesk/
├── backend/
│   ├── src/
│   │   ├── routes/        # endpoint + middleware wiring only
│   │   ├── controllers/   # HTTP <-> service translation
│   │   ├── services/      # business logic (incl. services/storage adapter)
│   │   ├── middlewares/   # auth, permit, validate, rate limit, upload, errors
│   │   ├── models/        # Mongoose schemas
│   │   ├── sockets/       # Socket.io auth + chat/notification handlers
│   │   ├── utils/         # response envelope, state machine, permissions, jwt, logger
│   │   ├── config/        # env / dev / prod split
│   │   └── docs/          # swagger.config.js
│   ├── tests/{unit,integration}/
│   ├── seed.js
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/    # TicketCard, Modal, FilterBar, Pagination, ChatBox,
│   │   │                  # NotificationBell, AttachmentUploader, CreateTicketModal
│   │   ├── layouts/        # AppLayout (sidebar + topbar + outlet)
│   │   ├── context/         # AuthContext, TicketContext
│   │   ├── services/        # every Axios call lives here
│   │   ├── pages/            # Login, TicketList, TicketDetail, Dashboard
│   │   └── sockets/           # socketClient.js
│   └── Dockerfile
├── postman/TicketDesk.postman_collection.json
└── docker-compose.yml
```
