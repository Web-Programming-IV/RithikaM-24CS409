# CampusRide — Experiment 1: Introduction to MERN Stack

CampusRide is a college transportation information app. It has a React/Vite frontend, an Express API, and a MongoDB database accessed with Mongoose. This practical demonstrates a role-based frontend, a demo-only login, and bus schedule CRUD operations.

## Practical record

### AIM

To create an initial MERN stack application that connects a React frontend to an Express backend and stores college bus information in MongoDB.

### ALGORITHM

1. Create separate frontend and backend folders for the CampusRide project.
2. Install React and Vite dependencies in the frontend and Express, CORS, dotenv, and Mongoose in the backend.
3. Configure the Express server, JSON parsing, CORS, MongoDB connection, and health endpoint.
4. Define a Mongoose Bus model and API routes to create, read, update, and delete bus records.
5. Build the landing page and let the visitor select Student, Faculty, Driver, or Admin.
6. Collect an email and password on the demo login page. The demonstration does not authenticate against the server.
7. Fetch the bus schedule from the Express API and display the MongoDB records in the dashboard.
8. Run the frontend and backend, verify the health endpoint, test bus CRUD operations, and inspect the pages in a browser.

### PROGRAM

The project files are separated by responsibility:

```text
CampusRide/
├── backend/
│   ├── models/Bus.js
│   ├── routes/busRoutes.js
│   ├── scripts/seedBuses.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── components/
        ├── pages/
        ├── styles/
        ├── App.jsx
        └── main.jsx
```

### OUTPUT

Expected output after starting the application:

- Backend terminal: `CampusRide API listening at http://localhost:5001`
- Backend terminal: `MongoDB connected to the CampusRide database.`
- Frontend terminal: Vite prints its local URL, normally `http://localhost:5173/`.
- Browser: CampusRide landing page, role selection, demo login, and role-based dashboard.
- Dashboard: bus number, route, departure and arrival times, and status loaded from the MongoDB API.

For the practical submission, capture screenshots of the landing page, role selection, dashboard, and a successful API response in your browser.

### OBSERVATION

The React frontend communicates with the Express API through the Vite `/api` proxy. Bus records are stored in the `buses` collection in the `campusride` database. The login is only a frontend demonstration; it does not provide secure authentication. Notifications are sample messages, and live GPS tracking is not implemented.

### RESULT

The CampusRide Experiment 1 application was built and tested locally. MongoDB connectivity, bus create/read/update/delete API operations, frontend loading, and role-based page navigation were verified.

## Requirements

- Node.js and npm
- MongoDB Community Server running locally, or a MongoDB connection URI
- Visual Studio Code
- Chrome or another modern browser

## Configure MongoDB

The example configuration uses a local MongoDB server:

```text
MONGODB_URI=mongodb://127.0.0.1:27017/campusride
```

In the backend folder, create `.env` from `.env.example` if `.env` does not already exist. Keep `.env` private; it is excluded by `.gitignore`. If you use MongoDB Atlas, put your own connection URI in `.env` and do not paste it into source files or commit it.

PowerShell command, run from `CampusRide/backend`:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

## Install and run

Open two terminals in VS Code.

### Terminal 1 — backend

Run these commands from the `CampusRide/backend` folder:

```powershell
npm install
npm run seed
npm run dev
```

`npm run seed` adds three demonstration bus records only when those bus numbers are not already present. It will not overwrite existing records.

### Terminal 2 — frontend

Run these commands from the `CampusRide/frontend` folder:

```powershell
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173/`. To create the production frontend bundle, run `npm run build` in the frontend folder.

The backend defaults to port `5001` because port `5000` was already occupied in the development environment. The frontend Vite configuration proxies `/api` requests to port `5001`.

## API endpoints

Base URL: `http://localhost:5001`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and MongoDB connection status |
| GET | `/api/buses` | List all buses |
| GET | `/api/buses/:id` | Read one bus |
| POST | `/api/buses` | Add a bus |
| PUT | `/api/buses/:id` | Update bus fields |
| DELETE | `/api/buses/:id` | Delete a bus |

Example PowerShell request to add a bus:

```powershell
$bus = @{
  busNumber = "CR-21"
  route = "East Gate — Main Campus"
  departureTime = "08:20 AM"
  arrivalTime = "08:50 AM"
  status = "On time"
  nextStop = "East Gate"
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://localhost:5001/api/buses" `
  -Method Post `
  -ContentType "application/json" `
  -Body $bus
```

The `status` field must be one of `On time`, `Delayed`, `Approaching`, or `Out of service`.

## GitHub submission — review before running

Run Git commands from the repository root, not from `CampusRide`. These commands stage only this project directory; review the staged file list before committing:

```powershell
git status --short
git add -- "24CS409- Web Programming IV/EXP 1/CampusRide"
git diff --cached --name-only
git diff --cached --check
```

If the staged list contains anything outside `24CS409- Web Programming IV/EXP 1/CampusRide`, stop and review it before committing. After confirming the staged list and the correct remote, commit and push explicitly:

```powershell
git commit -m "Add CampusRide Experiment 1 project"
git remote -v
git push origin main
```

Never use `git add .` for this submission. Confirm that `origin` is the intended staff repository before pushing. The current local clone's remote should be checked because its repository name may differ from the staff-provided template name.
