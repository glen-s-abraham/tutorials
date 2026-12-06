# Technical Implementation Plan: SprintDesk (001-sprintdesk-kanban)

## Architecture & Tech Stack (Grounded in constitution.md)
- Runtime: Node.js 22 LTS (`node:http`, `node:fs`, `node:crypto`, `node:test`)
- Frontend: Dark-IDE single-page Kanban UI (`public/index.html`, `styles.css`, `app.js`)
- Persistence: JSON file ledger (`data/tasks.json`) synced with browser `localStorage`

## Data Model
```json
{
  "id": "tsk_8f1c2a",
  "title": "Verify webhook idempotency keys",
  "priority": "high",
  "status": "todo",
  "createdAt": "2026-12-06T05:00:00.000Z"
}
```

## API Contracts
- `GET /api/tasks` -> `200 OK` returns ordered array of tasks
- `POST /api/tasks` -> validates title (1..120 chars) & priority -> `201 Created` (or `400 Bad Request`)
- `PATCH /api/tasks/:id` -> validates status (`todo|in-progress|done`) -> `200 OK` (or `400`/`404`)
- `DELETE /api/tasks/:id` -> removes task -> `204 No Content`
