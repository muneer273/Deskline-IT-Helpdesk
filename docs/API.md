# API reference

Base URL in local development: `http://localhost:5090/api`.

The client uses JSON and JWT bearer authentication. API endpoints with permissions are enforced server-side.

| Method | Path | Access |
| --- | --- | --- |
| GET | /health | Public |
| GET | /auth/demo | Public, indicates whether demo mode is enabled |
| POST | /auth/register | Public; creates Requester |
| POST | /auth/login | Public |
| GET | /me | Authenticated |
| GET | /tickets | Authenticated; requester sees own tickets |
| POST | /tickets | Authenticated |
| GET | /tickets/{id} | Owner or support staff |
| PATCH | /tickets/{id} | Agent/Admin |
| POST | /tickets/{id}/comments | Owner or support staff |
| GET | /agents | Agent/Admin |
| GET | /users | Admin |
| PATCH | /users/{id}/role | Admin |

## Examples

Use a local demo database. POST `/api/auth/login`:

```json
{"email":"agent@deskline.test","password":"DesklineDemo123!"}
```

The response has a token and a user DTO. Send the JWT in every authorized request:

```http
Authorization: Bearer <access-token>
Content-Type: application/json
```

Create a ticket with POST `/api/tickets`:

```json
{
  "title": "Unable to access shared drive",
  "description": "An access denied message appears when I connect.",
  "category": "Access",
  "priority": "High"
}
```

Search: GET `/api/tickets?search=drive&status=Open&priority=High`. Optional `mine=true` filters by requester or assignee ID. Staff can update with PATCH `/api/tickets/{id}`:

```json
{"status":"In progress","priority":"Medium","assigneeId":null}
```

Use the GUID from /agents to assign a support agent, or null to unassign. Add a comment with POST `/api/tickets/{id}/comments`:

```json
{"body":"Please try signing in again."}
```

Status codes: 200 OK, 201 Created, 400 invalid data, 401 missing/invalid credentials, 403 insufficient role, 404 absent/inaccessible ticket, 409 duplicate account, 429 login/register rate limit, 500 unexpected server error.

Categories: Hardware, Software, Network, Access, Other. Priorities: Low, Medium, High, Urgent. Statuses: Open, In progress, Waiting, Resolved.
