# Experiment 01 – Introduction to MERN Stack (CampusRide)

## Aim
To develop a basic full-stack web application using MongoDB, Express.js, React.js, and Node.js for the CampusRide College Bus Tracking System.

## Description
Experiment 1 establishes the foundational CampusRide MERN architecture by pairing a React 18 + Vite frontend with an Express.js + Mongoose backend connected to MongoDB. Visitors can explore the CampusRide landing page, select a campus role (Student, Faculty, Driver, Admin), sign in through the demonstration portal, and view live bus schedules and selected bus details retrieved directly from MongoDB.

## Features Implemented
- CampusRide Landing Page with live `/api/health` backend + MongoDB status indicator
- Interactive Role Selection page (`Student`, `Faculty`, `Driver`, `Admin`)
- Role-scoped demonstration Login page
- Role-tailored Dashboard overview with MongoDB bus schedule table and Selected Bus Details view
- Express REST API (`/api/health`, `/api/buses`) backed by Mongoose `Bus` schema
- Database seed script (`scripts/seedBuses.js`) for sample routes (`CR-08`, `CR-12`, `CR-03`)

## Folder Structure
```text
EXP 1 - Introduction to MERN Stack/
├── backend/
│   ├── models/Bus.js
│   ├── routes/busRoutes.js
│   ├── scripts/seedBuses.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── OUTPUT/
├── Experiment 01 - Introduction to MERN Stack.docx
├── Experiment 01 - Introduction to MERN Stack.pdf
└── README.md
```

## Software Requirements
- Node.js (v18+ / v24 tested) & npm
- MongoDB Community Server (v8.2 tested)
- Visual Studio Code & Modern Web Browser

## Installation Commands
```powershell
cd "EXP 1 - Introduction to MERN Stack/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install

cd "../frontend"
npm install
```

## Execution Commands
Start MongoDB, seed sample buses, then run backend and frontend in separate terminals:
```powershell
# Terminal 1 (Backend)
cd "EXP 1 - Introduction to MERN Stack/backend"
npm run seed
npm run dev

# Terminal 2 (Frontend)
cd "EXP 1 - Introduction to MERN Stack/frontend"
npm run dev
```
Open `http://localhost:5173/` in your browser.

## API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check Express API and MongoDB status |
| GET | `/api/buses` | List all buses from MongoDB |
| POST | `/api/buses` | Add a new bus record |
| GET | `/api/buses/:id` | Retrieve a bus by ID |
| PUT | `/api/buses/:id` | Update a bus record |
| DELETE | `/api/buses/:id` | Delete a bus record |

## OUTPUT SCREENSHOTS
1. [Landing Page](OUTPUT/01-Landing-Page.png)
2. [Role Selection](OUTPUT/02-Role-Selection.png)
3. [Login Page](OUTPUT/03-Login-Page.png)
4. [Student Dashboard](OUTPUT/04-Student-Dashboard.png)
5. [Bus Details](OUTPUT/05-Bus-Details.png)
6. [Backend Running](OUTPUT/06-Backend-Running.png)
7. [MongoDB Connected](OUTPUT/07-MongoDB-Connected.png)

## Result
The CampusRide Experiment 1 MERN Stack application was successfully implemented, connected to MongoDB, and verified across frontend navigation, API health checks, and live bus schedule display.
