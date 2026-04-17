# TaskTracker — Claude.md

## Project Overview

TaskTracker is a personal task manager web app. Users can add, complete, and delete tasks. All data persists in a JSON file on disk. No database required.

---

## Tech Stack

- **Backend:** Node.js with Express.js
- **Frontend:** Plain HTML + CSS + vanilla JavaScript (served via Express static middleware)
- **Data persistence:** JSON file on disk (`tasks.json`)
- **Port:** 3000

---

## Project Structure

```
tasktracker/
├── server.js               # Express server, API routes, JSON read/write
├── tasks.json              # Persistent data store (auto-created if missing)
├── public/
│   ├── index.html          # Single-page UI
│   ├── style.css           # Plain CSS, no frameworks
│   └── app.js              # Vanilla JS frontend logic
└── package.json
```

---

## API Routes

| Method   | Route                | Description                        |
|----------|---------------------|------------------------------------|
| `GET`    | `/api/tasks`         | Returns all tasks as JSON          |
| `POST`   | `/api/tasks`         | Creates a new task                 |
| `PATCH`  | `/api/tasks/:id`     | Toggles the `completed` field      |
| `DELETE` | `/api/tasks/:id`     | Deletes a single task by ID        |
| `DELETE` | `/api/tasks`         | Deletes **all** tasks (clear all)  |

---

## Data Model

Each task object stored in `tasks.json`:

```json
{
  "id": "uuid-string",
  "name": "Write unit tests",
  "subject": "Engineering",
  "estimatedTime": "2h",
  "dueBy": "2025-06-01",
  "completed": false,
  "createdAt": "2025-05-20T10:00:00.000Z"
}
```

---

## UI Components

### Add Task Form
- Fields: **Name** (text, required), **Subject** (text), **Estimated Time** (text, e.g. `2h`), **Due By** (date picker)
- Submit button sends a `POST /api/tasks` request
- Form clears after successful submission

### Task Table
Displays all tasks with columns:
- Name
- Subject
- Estimated Time
- Due By
- Status (Completed / Pending)
- Actions (toggle complete, delete)

### Complete / Incomplete Toggle
- Each row has a checkbox or button to toggle `completed`
- Sends `PATCH /api/tasks/:id`
- Row styling changes visually when a task is completed (e.g. strikethrough, muted colour)

### Progress Bar
- Shows ratio of completed tasks to total tasks
- Updates in real time after every action
- Displays a percentage label (e.g. `3 / 7 tasks completed — 42%`)

### Clear All Button
- Sends `DELETE /api/tasks` to wipe the entire task list
- Resets the progress bar to 0%
- Prompts a confirmation dialog before executing

---

## Behaviour & Business Rules

- Task `id` is generated server-side (use `crypto.randomUUID()` — no external dependency needed)
- `tasks.json` is read from disk on every request and written back on every mutation (acceptable for a personal tool at this scale)
- If `tasks.json` does not exist on startup, the server creates it with an empty array `[]`
- The server must send proper `Content-Type: application/json` headers on all API responses
- All API errors return a JSON body: `{ "error": "human-readable message" }`

---

## CSS Constraints

- **No CSS frameworks** — write all styles from scratch in `style.css`
- Use CSS custom properties (variables) for colours and spacing to keep the stylesheet maintainable
- The layout should be responsive enough to be usable on a laptop screen (no mobile-first requirement, but avoid hard-coded pixel widths that break at 1024px)
- Completed tasks should be visually distinct (e.g. reduced opacity + `text-decoration: line-through`)

---

## Development Setup

```bash
npm init -y
npm install express
node server.js
# App available at http://localhost:3000
```

No build step, no bundler. All frontend files are served directly from `public/` via Express:

```js
app.use(express.static('public'));
```

---

## Common Pitfalls to Avoid

- Do not use `require('uuid')` — use the built-in `crypto.randomUUID()` (Node 14.17+)
- Do not `JSON.parse` the request body manually — use `express.json()` middleware
- Do not forget to add `express.json()` before route definitions, otherwise `req.body` will be `undefined`
- The `DELETE /api/tasks` (clear all) and `DELETE /api/tasks/:id` (single) routes must be ordered correctly in Express — put the more specific pattern first if needed, or use a query param approach
- Always write the **full** updated array back to `tasks.json` after mutations, not just the changed task

---

## Key Implementation Notes for Claude

- Keep `server.js` self-contained: read/write helpers, middleware, and route handlers all in one file
- Keep `app.js` self-contained: fetch calls, DOM manipulation, and progress bar logic all in one file
- Render the task table by clearing and re-rendering the full `<tbody>` after each API call — no need for a diffing strategy
- The progress bar can be a `<div>` with a child `<div>` whose `width` is set via inline style percentage
- Use `async/await` with `fetch` in the frontend; use `fs.promises` (not callback-based `fs`) in the backend