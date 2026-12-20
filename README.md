# TaskFlow – Task Management System

TaskFlow is a MERN application for the Frigga Cloud Software Developer Intern assessment. Scattered reminders make it difficult to see what is due and what is already complete. TaskFlow keeps tasks in MongoDB and shows the whole workload alongside a searchable list.

![TaskFlow desktop dashboard](screenshots/dashboard.png)

## Features

- Create, read, edit and delete tasks. Deletion requires confirmation.
- Record a title, optional description, priority, status and due date.
- Search titles without case sensitivity and combine status and priority filters.
- See total, pending, in-progress and completed counts across **all** tasks, even when filtering.
- Use the dashboard on desktop or mobile, with loading, empty, validation, retry and error states.

## Installation

Use Node.js 22.12 or later in the Node 22 line, npm, and a running MongoDB Community Server or MongoDB Atlas cluster. Run commands from the project root. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

1. Install both workspaces with one command.

   ```sh
   npm ci
   ```

2. For a fresh clone, copy the example to a root-level `.env`. Keep your existing file if already configured.

   ```powershell
   Copy-Item .env.example .env
   ```

   On macOS or Linux use `cp .env.example .env`.

3. Configure MongoDB using one of the options below.
4. Start the backend and frontend together.

   ```sh
   npm run dev
   ```

   Alternatively, run `npm run server` and `npm run client` in separate terminals. The server waits for MongoDB before listening.

5. Open [TaskFlow](http://localhost:5173). Check [API health](http://127.0.0.1:5000/api/health) for `{"connected":true}`. Choose **New task**, enter a title and due date, and save. Refresh to verify persistence. Use the pencil to update status and the trash icon to delete.

### MongoDB configuration

**Standard local installation** — Start the MongoDB service. The example uses `MONGODB_URI=mongodb://127.0.0.1:27017/taskflow`. MongoDB creates the database when data is first stored.

**Original assessment workspace on Windows** — The existing ignored file uses `mongodb://127.0.0.1:27118/taskflow`. This dedicated instance keeps data outside OneDrive. If it stops, restart it in a separate PowerShell window and keep the window open.

```powershell
New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\TaskFlowData"
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "$env:LOCALAPPDATA\TaskFlowData" --bind_ip 127.0.0.1 --port 27118
```

**Atlas** — Create a cluster and a database user with read/write access to taskflow. Allow your current IP in Network Access. Copy the Node.js connection string from Connect → Drivers, supply the database user and URL-encoded password, and set the database path to `/taskflow` before the query string. Save the URI only in `MONGODB_URI` in the root `.env`. Restart the server.

Never commit or share `.env`. Only values prefixed with `VITE_` should be considered public browser configuration. Keep credentials out of them. If changing the API port, update both `PORT` and `VITE_API_URL` (include `/api`). Set `CLIENT_ORIGIN` to the exact browser origin, without a trailing slash. Vite expects port 5173 to be free.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 7, Axios, Lucide React and responsive CSS |
| Backend | Node.js, Express 5, CORS and dotenv |
| Persistence | MongoDB and Mongoose 8 |
| Development and testing | npm workspaces, concurrently and the Node.js test runner |

## Architecture

React components use local state and standard CSS. Vite handles development and builds. Axios sends JSON over HTTP to Node.js and Express 5. Express applies CORS and parses JSON, then routes requests to controllers. Mongoose validates documents and persists them in MongoDB.

For example, submitting **New task** calls the submit handler in App.jsx. Axios sends POST /api/tasks. The controller checks the payload, then Mongoose validates and saves the task. Express returns the saved document with HTTP 201. React adds it to state and recalculates the counts. If validation fails, the error handler returns HTTP 400 and the form stays open.

```text
TaskFlow/
├── backend/
│   ├── config/database.js       Environment and MongoDB connection
│   ├── models/Task.js           Schema, defaults and validation
│   ├── routes/tasks.js          HTTP methods and paths
│   ├── controllers/tasks.js     CRUD operations
│   ├── app.js                   Middleware, health and errors
│   ├── server.js                Startup
│   ├── api.test.js              Integration tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── main.jsx             React entry point
│   │   ├── App.jsx              Dashboard, task rows, filters and API calls
│   │   ├── Controls.jsx         Reusable select and task dialog
│   │   └── style.css            Responsive layout
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── screenshots/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## REST API

Base URL is `http://127.0.0.1:5000/api`. Send JSON with `Content-Type: application/json`. Replace `:id` with the returned MongoDB `_id`.

| Method | Path | Success |
| --- | --- | --- |
| GET | /health | 200 with connection state, 503 if disconnected |
| GET | /tasks | 200 with an array, newest first |
| GET | /tasks/:id | 200 with one task |
| POST | /tasks | 201 with the new task |
| PATCH | /tasks/:id | 200 with the updated task |
| DELETE | /tasks/:id | 204 with no response body |

Example request body for POST /tasks

```json
{
  "title": "Prepare sprint demo",
  "description": "Record the dashboard walkthrough",
  "priority": "High",
  "status": "Pending",
  "dueDate": "2027-01-15"
}
```

Title is required after trimming and limited to 120 characters. Due date is a required calendar date in YYYY-MM-DD format. Description defaults to an empty string and allows 2,000 characters. Priority accepts Low, Medium (default) or High. Status accepts Pending (default), In Progress or Completed. PATCH accepts one or more of these fields, for example `{"status":"Completed"}`. Responses also include `_id`, `createdAt` and `updatedAt`.

Errors return a JSON `message`. Invalid fields, JSON or IDs return 400. Missing tasks and unknown routes return 404. Oversized bodies return 413. Unsupported request encodings return 415. Unexpected failures return 500.

## Testing and results

Run `npm run build` to produce frontend/dist. Run `npm test` with a local test MongoDB listening on port 27017, or explicitly select the dedicated instance as tested here.

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27118"
npm test
```

The Node test runner starts Express on an ephemeral port. It uses a unique taskflow_test database and drops that generated database after the run. Tests read TEST_MONGODB_URI from the shell independently of the application .env. Use a disposable local test server with permission to create and drop test databases.

| Check | Observed result |
| --- | --- |
| Node 22.19.0, MongoDB 8.2 integration | Passed on port 27118. Node reported 4 passes including the parent test and 3 subtests, 0 failures. |
| Health and persistence | Verified connected state, creation, list, single read, update, deletion, database counts and missing record response. |
| Validation | Rejected missing fields, whitespace title, numeric title, invalid priority/status, impossible dates, year zero, malformed ID, unsupported JSON charset and invalid update. |
| Vite production build | Passed, 1,639 modules transformed. |
| One-time headless Chrome walkthrough | Created five temporary tasks, reloaded, combined search and filters, cleared filters, submitted an edit and confirmed deletions. Verified the empty list through the API. |
| Final Chrome integration review | Passed creation, whitespace validation, persistence after reload, combined filters, status update verified through the API, canceling deletion and confirmed deletion verified by HTTP 404. No horizontal overflow at 390 px. |

The browser checks were run separately against the local application. Only backend tests are included in `npm test`. To repeat the browser review, create a high-priority pending task, reload, search for its title and filter by High and Completed. Clear filters, edit the task to Completed, then cancel deletion once before confirming it. Refresh and check that the task stays deleted.

## Screenshots

[Desktop dashboard](screenshots/dashboard.png) · [Mobile dashboard at 390 px](screenshots/mobile.png)

<img src="screenshots/mobile.png" alt="TaskFlow mobile dashboard with filters and task cards" width="320">

The screenshots show temporary tasks entered through the form. New databases start empty.

## Known limitations

- One shared task list with no authentication. The API binds to localhost for development.
- All tasks load at once. Filtering is client-side, and other browser sessions need a refresh to see updates.
- Dates have no time or reminders. Past dates are allowed.
- Atlas, deployment, other browsers and physical mobile devices were not tested.

## AI development experience

Codex assisted with implementation and verification. **Code0 activities are pending.** Complete three to five rows after actually performing those activities in Code0. Remove unused rows before submission. Record the specific suggestion, your decision and evidence from your own verification.

| Activity | Actual Code0 prompt or action | What Code0 suggested | What I changed or rejected and why | How I verified it and what I learned |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
