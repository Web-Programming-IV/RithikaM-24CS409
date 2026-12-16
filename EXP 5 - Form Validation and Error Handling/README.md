# Experiment 05 – Form Validation and Error Handling in React

## Aim
To implement controlled form validation, loading states, duplicate-submission prevention, and structured backend validation and error handling in CampusRide, integrated with Experiment 4 JWT authentication and complete CampusRide features.

## Description
Experiment 5 completes the full-stack CampusRide application by extending Experiment 4's JWT authentication with strict client-side and server-side validation, structured `{ message, errors }` error mapping, Socket.IO real-time updates, and MongoDB persistence for buses, stops, passenger allocations, trip telemetry, replacement buses, pickup requests, absence notices, class advisor lateness alerts, complaints, and admin reports.

## Features Implemented
- **Frontend Validation**: Controlled forms (`validators.js`) validating required fields, email format, password length (`>= 6`), confirm-password matching, and role selection with inline field errors (`.field-error`), loading spinners, and double-submit prevention
- **Backend Validation & Error Handling**: Express validators checking empty fields, email format, password length, allowed roles, duplicate email (`409`), invalid login credentials (`401`), role mismatch (`403`), Mongoose validation/cast errors (`400`), and DB unavailability (`503`)
- **Complete CampusRide Workflows**:
  - Student: Live Leaflet map, schedule, pickup/absence requests, class advisor lateness alerts, complaints
  - Faculty: Shuttle tracking, delay notices, validated transport messages & issue reports
  - Driver: Real passenger roster, trip start/end, GPS sharing, delay/route-change/breakdown alerts
  - Admin: Bus CRUD, passenger allocation, replacement bus dispatch, complaint resolution, live MongoDB reports

## Folder Structure
```text
EXP 5 - Form Validation and Error Handling/
├── backend/
│   ├── middleware/authMiddleware.js
│   ├── models/ (Bus.js, CommuteRequest.js, Notification.js, User.js)
│   ├── routes/ (authRoutes.js, busRoutes.js, notificationRoutes.js, reportRoutes.js, requestRoutes.js)
│   ├── scripts/seedData.js
│   ├── utils/validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── utils/ (apiClient.js, validators.js)
│   │   ├── components/
│   │   ├── pages/dashboards/
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── OUTPUT/
├── Experiment 05 - Form Validation and Error Handling.docx
└── README.md
```

## Software Requirements
- Node.js & npm
- MongoDB Server running on `127.0.0.1:27017`

## Installation Commands
```powershell
cd "EXP 5 - Form Validation and Error Handling/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install

cd "../frontend"
npm install
```

## Execution Commands
```powershell
# Terminal 1 (Backend + Socket.IO)
cd "EXP 5 - Form Validation and Error Handling/backend"
npm run seed
npm run dev

# Terminal 2 (Frontend)
cd "EXP 5 - Form Validation and Error Handling/frontend"
npm run dev
```

## API Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Validated user registration (`400` / `409` / `201`) |
| POST | `/api/auth/login` | Validated login & role check (`400` / `401` / `403` / `200`) |
| GET / POST / PUT / DELETE | `/api/buses` | Bus CRUD, trip GPS (`/trip`), replacement (`/replacement`) |
| GET / POST | `/api/notifications` | Live role-filtered & broadcast notifications |
| GET / POST / PATCH | `/api/requests` | Pickup, absence, advisor lateness, complaints, messages |
| GET | `/api/reports/summary` | Admin transportation analytics from MongoDB |

## OUTPUT SCREENSHOTS
1. [Registration Form](OUTPUT/01-Registration-Form.png)
2. [Empty Field Validation](OUTPUT/02-Empty-Field-Validation.png)
3. [Invalid Email Validation](OUTPUT/03-Invalid-Email-Validation.png)
4. [Password Validation](OUTPUT/04-Password-Validation.png)
5. [Duplicate Email Error](OUTPUT/05-Duplicate-Email-Error.png)
6. [Successful Registration](OUTPUT/06-Successful-Registration.png)
7. [Invalid Login Error](OUTPUT/07-Invalid-Login-Error.png)
8. [Backend Error Handling](OUTPUT/08-Backend-Error-Handling.png)

## Result
Complete client-side and server-side form validation, structured error handling, JWT authentication, and full CampusRide MERN workflows were successfully implemented and verified.
