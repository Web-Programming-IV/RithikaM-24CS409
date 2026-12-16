# Experiment 02 – Building REST APIs with Express.js and MongoDB

## Aim
To develop and test RESTful APIs using Express.js and MongoDB (via Mongoose) for managing CampusRide college bus records with input validation and proper HTTP error handling.

## Description
Experiment 2 implements a dedicated REST API service (`campusride_exp2`) supporting full CRUD lifecycle operations (`POST`, `GET`, `GET by ID`, `PUT`, `DELETE`), query status filtering, Mongoose schema validation, ObjectId validation, duplicate key conflict handling (`409`), and database availability checks (`503`).

## Features Implemented
- Unified `Bus` Mongoose model (`busNumber`, `route`, `departureTime`, `arrivalTime`, `status`, `nextStop`)
- Strict JSON payload validation rejecting unknown fields, non-object bodies, and empty strings
- MongoDB ObjectId validation (`400 Bad Request`) and missing resource handling (`404 Not Found`)
- Unique uppercase `busNumber` enforcement (`409 Conflict`)
- Sample data seed script (`scripts/seedBuses.js`) and REST Client suite (`test-api.http`)

## Folder Structure
```text
EXP 2 - REST API Development/
├── backend/
│   ├── models/Bus.js
│   ├── routes/busRoutes.js
│   ├── scripts/seedBuses.js
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   └── test-api.http
├── OUTPUT/
├── Experiment 02 - REST API Development.docx
└── README.md
```

## Software Requirements
- Node.js & npm
- MongoDB Server running on `127.0.0.1:27017`
- VS Code REST Client extension or Postman

## Installation Commands
```powershell
cd "EXP 2 - REST API Development/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install
```

## Execution Commands
```powershell
cd "EXP 2 - REST API Development/backend"
npm run seed
npm run dev
```
The API listens at `http://localhost:5001`. Test requests interactively using `backend/test-api.http`.

## API Endpoints
| Method | Endpoint | Purpose | Expected Status |
|---|---|---|---|
| GET | `/api/health` | API and MongoDB health status | `200 OK` |
| POST | `/api/buses` | Create a new bus record | `201 Created` |
| GET | `/api/buses` | Retrieve all buses (optional `?status=`) | `200 OK` |
| GET | `/api/buses/:id` | Retrieve single bus by ID | `200 OK` / `404` |
| PUT | `/api/buses/:id` | Update bus fields | `200 OK` / `400` / `404` |
| DELETE | `/api/buses/:id` | Delete a bus record | `200 OK` / `404` |

## OUTPUT SCREENSHOTS
1. [MongoDB Connection](OUTPUT/01-MongoDB-Connection.png)
2. [POST API](OUTPUT/02-POST-API.png)
3. [GET API](OUTPUT/03-GET-API.png)
4. [GET by ID](OUTPUT/04-GET-By-ID.png)
5. [PUT API](OUTPUT/05-PUT-API.png)
6. [DELETE API](OUTPUT/06-DELETE-API.png)
7. [API Error Handling](OUTPUT/07-API-Error-Handling.png)

## Result
The CampusRide Experiment 2 REST API was successfully implemented and tested against MongoDB across all CRUD endpoints and negative error-handling scenarios.
