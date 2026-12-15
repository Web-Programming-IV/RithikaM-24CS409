# CampusRide — Experiment 2

## Experiment

**Title:** Building REST APIs with Express.js and MongoDB  
**Project:** CampusRide — College Bus Tracking System

## AIM

To build and test a REST API with Express.js, Node.js, MongoDB, and Mongoose for creating, viewing, updating, and deleting college bus records.

## Software requirements

- Visual Studio Code
- Node.js and npm
- MongoDB Community Server running locally, or a MongoDB connection URI
- REST Client extension for Visual Studio Code (for `backend/test-api.http`)
- The existing CampusRide React frontend in `EXP 1/CampusRide/frontend`

## Folder structure

```text
EXP 2/
├── Building REST APIs with Express.js , MongoDB.docx   (provided course file)
├── Readme.md                                           (provided course file)
└── CampusRide/
    ├── .gitignore
    ├── README.md
    └── backend/
        ├── .env                                        (local configuration; ignored by Git)
        ├── .env.example                                (configuration template)
        ├── models/
        │   └── Bus.js
        ├── routes/
        │   └── busRoutes.js
        ├── test-api.http
        ├── package.json
        └── server.js
```

The React frontend is intentionally reused from Experiment 1 rather than copied. Its Vite development server already forwards `/api` requests to `http://localhost:5001`.

## Setup and run

Open a terminal in `EXP 2/CampusRide/backend` and install the backend packages:

```powershell
npm install
```

Make sure MongoDB is running. The local `backend/.env` is configured to use:

```text
mongodb://127.0.0.1:27017/campusride_exp2
```

To use MongoDB Atlas or another server, replace `MONGODB_URI` in `backend/.env` with your own connection URI. Do not share or commit a URI containing credentials.

Start the API from `EXP 2/CampusRide/backend`:

```powershell
npm run dev
```

Expected terminal messages:

```text
CampusRide API listening at http://localhost:5001
MongoDB connected to the campusride_exp2 database.
```

The health endpoint is `http://localhost:5001/api/health`. A successful response resembles:

```json
{
  "status": "ok",
  "service": "CampusRide API",
  "database": "connected"
}
```

If MongoDB is not available, the API reports the connection error and bus requests return HTTP 503 rather than pretending the database operation succeeded.

## React frontend integration

The existing frontend is at `EXP 1/CampusRide/frontend`. In a second terminal:

```powershell
cd "24CS409- Web Programming IV\EXP 1\CampusRide\frontend"
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The existing dashboard's `/api/buses` request is proxied to this Experiment 2 API on port 5001. No Experiment 1 source files are changed by this experiment.

## API endpoints

| Method | Endpoint | Purpose | Success |
| --- | --- | --- | --- |
| `POST` | `/api/buses` | Create a bus | `201 Created` |
| `GET` | `/api/buses` | List buses | `200 OK` |
| `GET` | `/api/buses/:id` | Read one bus | `200 OK` |
| `PUT` | `/api/buses/:id` | Update supplied bus fields | `200 OK` |
| `DELETE` | `/api/buses/:id` | Delete a bus | `200 OK` |
| `GET` | `/api/health` | Check API and database state | `200 OK` |

Bus request example:

```json
{
  "busNumber": "TN 49 AB 1234",
  "route": "Thanjavur to College",
  "status": "On Time",
  "arrivalTime": "8:30 AM"
}
```

The status may be `On Time`, `Delayed`, `Approaching`, or `Out of Service`; if omitted, it defaults to `On Time`. Bus numbers are stored uppercase and must be unique.

The existing dashboard also displays a departure-time column. To keep it compatible without changing or copying the Experiment 1 frontend, `departureTime` is accepted as an optional extra field and defaults to `Not specified`; the four required Experiment 2 fields remain unchanged.

### Error responses

- Invalid MongoDB ID: HTTP `400`, `{"message":"The bus ID is not valid."}`
- Bus not found: HTTP `404`, `{"message":"Bus was not found."}`
- Invalid request fields: HTTP `400` with a descriptive `message`
- Duplicate bus number: HTTP `409`, `{"message":"A bus with that bus number already exists."}`
- MongoDB disconnected: HTTP `503` with a database availability message

## API testing in VS Code

Install the REST Client extension, open `backend/test-api.http`, and use **Send Request** above each request. Run the create request first; the other requests use its returned MongoDB ID. The file includes create, list, read-by-ID, update, delete, invalid-ID, and missing-record requests.

Expected create response (`201`):

```json
{
  "busNumber": "TN 49 AB 1234",
  "route": "Thanjavur to College",
  "status": "On Time",
  "arrivalTime": "8:30 AM",
  "_id": "<MongoDB-generated id>"
}
```

Expected update response (`200`) includes the updated field, for example `"status": "Delayed"`. After deletion, the API returns `{"message":"Bus deleted successfully.","bus":{...}}`. Repeating a read for that ID returns HTTP `404`.

## ALGORITHM

1. Load configuration from `.env`, then configure Express JSON parsing and CORS.
2. Connect Mongoose to the configured MongoDB database.
3. Define the Bus schema with required bus number, route, and arrival time, plus a default status.
4. Mount the bus routes under `/api/buses`.
5. For each request, validate its JSON fields and, when needed, the MongoDB ID.
6. Use Mongoose to create, retrieve, update, or delete the corresponding database record.
7. Return the result as JSON with the appropriate HTTP status code.
8. Report validation, duplicate-record, missing-record, and database-connection errors explicitly.

## OBSERVATION

The API stores bus details in MongoDB and returns JSON for every operation. Required fields and MongoDB IDs are validated. Missing records, invalid input, duplicate bus numbers, and database disconnection produce explicit HTTP errors.

## RESULT

The CampusRide Experiment 2 REST API is implemented with Express.js, Mongoose, and MongoDB. Its CRUD endpoints can be tested using the included REST Client requests and used by the existing Experiment 1 dashboard.

## Safe Git commands

From the repository root, review and stage only this experiment:

```powershell
git status --short
git add -- "24CS409- Web Programming IV/EXP 2/CampusRide"
git diff --cached --stat
git diff --cached
```

Only commit after reviewing the staged changes. These commands do not push anything to GitHub.
