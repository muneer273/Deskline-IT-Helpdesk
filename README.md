# Deskline — IT Helpdesk Management System

An original full-stack helpdesk application for logging, assigning and resolving IT support tickets. It models the workflow of an internal IT service desk, connecting user requests with support agents and administrators.

![Deskline dashboard](docs/dashboard.png)

## What it does

- Register or sign in with a local account.
- Submit a support request with a category, priority and description.
- View a dashboard, search tickets, filter by status/priority and track assigned work.
- Assign tickets, update priorities and progress, and reopen or resolve requests.
- Exchange comments and keep an automatic audit-style history of changes.
- View recent ticket updates from the notification menu.
- Manage support roles as an administrator.
- Store users, tickets and comments in a relational database.

### Roles

| Role | Permissions |
| --- | --- |
| Requester | Create tickets, view and comment on their own tickets |
| Agent | View all tickets, assign work, update tickets, leave comments |
| Admin | Agent permissions plus user and role management |

Authorization is enforced by the API, not only by the UI.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, CSS, Lucide |
| Backend | ASP.NET Core 10 minimal REST API, C# |
| Persistence | Entity Framework Core, SQLite (local), PostgreSQL (Docker) |
| Authentication | JWT bearer tokens, ASP.NET password hashing, role checks |
| Tests | xUnit, Node API smoke tests, Playwright browser tests |
| DevOps | Docker Compose, GitHub Actions |
| API documentation | OpenAPI JSON |

## Run locally (Windows / macOS / Linux)

Requirements: **.NET SDK 10** (latest patched 10.0.x), **Node.js 24 LTS**, npm, and optionally Git. Docker is not required for the local SQLite version.

1. Open a terminal in the project folder.
2. Start the API:
   ```sh
   dotnet run --project server
   ```
   This starts the API at http://localhost:5090, creates a local SQLite database and seeds fictional demo data in Development. Leave the terminal open.
3. Open another terminal in the project folder:
   ```sh
   cd client
   npm ci
   npm run dev
   ```
4. Open **http://localhost:5173**. Click Administrator, Support agent or Requester to try the different roles.

Windows: double-click `start-api.cmd` and then `start-client.cmd` if .NET and Node are installed. Keep both windows open.

Development demo accounts share the password `DesklineDemo123!`:

| Role | Email |
| --- | --- |
| Administrator | admin@deskline.test |
| Support agent | agent@deskline.test |
| Requester | user@deskline.test |

The accounts, data and password are intentionally fictional demo fixtures. Do not reuse the password in a real system. The database persists locally between restarts. Delete `server/deskline.db` **only if you intentionally want to reset local demo data**, with the API stopped.

## Run PostgreSQL with Docker Compose

Install Docker Desktop (Windows/macOS) or Docker Engine with Compose. Copy `.env.example` to `.env` and fill in a unique database password and a random JWT secret of at least 32 bytes. In PowerShell, create a random key using:

```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

Use a database password without semicolons for the provided connection-string format. Do not commit `.env`.

```sh
docker compose up --build
```

Open **http://localhost:8080**. Compose builds the React frontend, serves it from ASP.NET and starts PostgreSQL with a persistent volume. The demo is bound to loopback by default; do not expose it to the internet. Stop with `docker compose down` (keeps PostgreSQL data). `docker compose down -v` deletes the database volume.

## Architecture

```mermaid
flowchart LR
    U[Browser] --> R[React + TypeScript]
    R -->|HTTP / JSON + JWT| API[ASP.NET Core minimal API]
    API --> A[Authentication and role checks]
    API --> V[Ticket validation and workflow]
    V --> E[Entity Framework Core]
    A --> E
    E --> D[(SQLite or PostgreSQL)]
```

```mermaid
erDiagram
    DESK_USER ||--o{ TICKET : requests
    DESK_USER o|--o{ TICKET : assigned_to
    TICKET ||--o{ TICKET_COMMENT : has
    DESK_USER ||--o{ TICKET_COMMENT : writes
```

The API maps entities to DTOs so password hashes are not returned. Ticket comments keep both user messages and status/priority/assignment changes. TicketRules contains input validation and lifecycle rules, including the resolution timestamp.

## REST API

The OpenAPI document is available in Development at **http://localhost:5090/openapi/v1.json** (or http://localhost:8080/openapi/v1.json via Compose). See [API examples](docs/API.md) for requests, response codes and endpoints.

## Test the application

### Backend unit tests
```sh
dotnet test tests/Deskline.Tests.csproj
```

### API integration smoke test
With the development API running and demo accounts enabled:
```sh
node tests/api-smoke.mjs
```
The script creates a test account and ticket, exercises authentication, authorization, validation, the ticket workflow and role changes. Use a disposable/demo database, not real data.

### Browser tests
With API and frontend running:
```sh
cd client
npx playwright install chromium
npm run test:e2e
```

### Build frontend
```sh
cd client
npm run build
```

GitHub Actions runs the unit tests, frontend build and browser tests on push/pull request. It also runs the API smoke test.

## Screenshots

### Login
![Login](docs/login.png)

### Ticket details and activity
![Ticket details](docs/ticket-details.png)

## Repository layout

```
Deskline/
  server/                  ASP.NET Core API, EF Core models, demo seed
  client/                  React TypeScript user interface and E2E tests
  tests/                   xUnit and API smoke tests
  docs/                    Screenshots, API guide and Norwegian setup notes
  .github/workflows/ci.yml  Build and test automation
  Dockerfile
  compose.yaml
```

## Security and scope

This is an educational portfolio project, not a production helpdesk. Passwords are hashed using ASP.NET's PasswordHasher; JWTs expire, the API rechecks user roles on authentication, enforces ticket ownership and applies rate limiting to login and registration. Development generates a temporary JWT secret unless one is configured. Production startup requires a configured secret; demo seeding is forbidden in Production.

The prototype uses EF Core EnsureCreated for initial schema creation rather than migrations, has a 500-ticket list limit, and keeps the session token in sessionStorage. Recent updates are fetched with the ticket list; there are no push notifications or emails. For real deployment add migrations, HTTPS, stronger authentication/session management (e.g. secure HttpOnly cookie auth or external identity), verified enrollment, password reset/MFA, monitoring, backups, pagination and security review. Existing demo databases keep their seeded accounts: never deploy a demo database.

This source was created with AI assistance as a starting portfolio project. Review, run, modify and explain the code yourself before describing it as your own work in job interviews.

See [Norwegian setup and GitHub instructions](docs/START_HER_NO.md) to get started.
