# CampusRide – College Bus Tracking and Transportation Management System

**Course:** 24CS409 – Web Programming IV  
**Stack:** MongoDB · Express.js · React.js · Node.js (MERN) · JWT · Socket.IO · Leaflet

## Project Overview
CampusRide is a full-stack college transportation management platform built progressively across five Web Programming practical experiments. It connects Students, Faculty, Drivers, and Transport Administrators in one unified system for bus allocation, live route & stop tracking, arrival estimates, trip telemetry, commuter requests, delay & replacement notifications, and transportation reporting.

## Objectives
- Provide a centralized view of college bus routes, stops, schedules, and arrival estimates.
- Support four distinct campus roles (**Student**, **Faculty**, **Driver**, and **Admin**) with secure JWT authentication and role-based access control.
- Enable real-time trip start/end updates, GPS coordinate sharing, and instant delay/breakdown/route-change notifications.
- Allow students to submit pickup requests, absence notices, transportation complaints, and class advisor lateness alerts.
- Enforce thorough client-side React form validation and structured Express/MongoDB error handling.

## User Roles & Implemented Features
- **Student Dashboard:** Profile, assigned bus & stops, Leaflet live map, ETA, schedule search, live notifications, pickup requests, absence alerts, class advisor lateness notifications, and transportation complaints.
- **Faculty Dashboard:** Profile, assigned shuttle & stops, Leaflet map, schedule, delay updates, and validated transport message/issue reporting.
- **Driver Dashboard:** Secure login, assigned bus, MongoDB passenger roster, start/end trip controls, live GPS coordinate sharing, pickup/absence request review, and delay/route-change/breakdown alerts.
- **Admin Dashboard:** Account & bus/stop allocation, full Bus CRUD, replacement bus dispatch, complaint/request resolution, live fleet map, and MongoDB transportation summary reports.

## Technology Stack
| Layer | Technology |
|---|---|
| Frontend | React.js 18, Vite 6, CSS3 |
| Maps & Real-Time | Leaflet 1.9, OpenStreetMap, Socket.IO 4.8 |
| Backend | Node.js, Express.js 4 |
| Database | MongoDB 8.2, Mongoose 9 |
| Authentication & Security | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |

## Overall Architecture
```text
React Frontend (Vite :5173)
   ├── /api/* (REST JSON + Bearer JWT) ──▶ Express.js API (:5001) ──▶ MongoDB (:27017)
   └── /socket.io (WebSockets)         ──▶ Socket.IO Server      ──▶ Live Bus & Alert Push
```

## Repository Structure
```text
RithikaM-24CS409/
├── EXP 1 - Introduction to MERN Stack/
├── EXP 2 - REST API Development/
├── EXP 3 - React Frontend Development/
├── EXP 4 - JWT Authentication/
├── EXP 5 - Form Validation and Error Handling/
├── EXP 6 - Connecting Frontend with Backend/
├── 24CS409- Web Programming IV/        (Remaining course experiment templates EXP 7–10)
├── .gitignore
└── README.md
```

## Installation & Execution (Complete Application – EXP 5)
Ensure MongoDB is running locally on `127.0.0.1:27017` (or set your URI in `backend/.env`).

```powershell
# 1. Backend setup
cd "EXP 5 - Form Validation and Error Handling/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install
npm run seed
npm run dev

# 2. Frontend setup (in a second terminal)
cd "EXP 5 - Form Validation and Error Handling/frontend"
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser. Seeded accounts (`Password123!`):
- Student: `student@campusride.edu`
- Faculty: `faculty@campusride.edu`
- Driver: `driver@campusride.edu`
- Admin: `admin@campusride.edu`

## Experiment Documentation & Deliverables

### EXP 1 – Introduction to MERN Stack
- Folder: [EXP 1 - Introduction to MERN Stack](EXP%201%20-%20Introduction%20to%20MERN%20Stack/)
- Word Document: [Experiment 01 - Introduction to MERN Stack.docx](EXP%201%20-%20Introduction%20to%20MERN%20Stack/Experiment%2001%20-%20Introduction%20to%20MERN%20Stack.docx)
- PDF Document: [Experiment 01 - Introduction to MERN Stack.pdf](EXP%201%20-%20Introduction%20to%20MERN%20Stack/Experiment%2001%20-%20Introduction%20to%20MERN%20Stack.pdf)
- README: [EXP 1 README](EXP%201%20-%20Introduction%20to%20MERN%20Stack/README.md)
- Output Screenshots: [EXP 1 OUTPUT](EXP%201%20-%20Introduction%20to%20MERN%20Stack/OUTPUT/)

### EXP 2 – REST API Development
- Folder: [EXP 2 - REST API Development](EXP%202%20-%20REST%20API%20Development/)
- Word Document: [Experiment 02 - REST API Development.docx](EXP%202%20-%20REST%20API%20Development/Experiment%2002%20-%20REST%20API%20Development.docx)
- PDF Document: [Experiment 02 - REST API Development.pdf](EXP%202%20-%20REST%20API%20Development/Experiment%2002%20-%20REST%20API%20Development.pdf)
- README: [EXP 2 README](EXP%202%20-%20REST%20API%20Development/README.md)
- Output Screenshots: [EXP 2 OUTPUT](EXP%202%20-%20REST%20API%20Development/OUTPUT/)

### EXP 3 – React Frontend Development
- Folder: [EXP 3 - React Frontend Development](EXP%203%20-%20React%20Frontend%20Development/)
- Word Document: [Experiment 03 - React Frontend Development.docx](EXP%203%20-%20React%20Frontend%20Development/Experiment%2003%20-%20React%20Frontend%20Development.docx)
- PDF Document: [Experiment 03 - React Frontend Development.pdf](EXP%203%20-%20React%20Frontend%20Development/Experiment%2003%20-%20React%20Frontend%20Development.pdf)
- README: [EXP 3 README](EXP%203%20-%20React%20Frontend%20Development/README.md)
- Output Screenshots: [EXP 3 OUTPUT](EXP%203%20-%20React%20Frontend%20Development/OUTPUT/)

### EXP 4 – JWT Authentication
- Folder: [EXP 4 - JWT Authentication](EXP%204%20-%20JWT%20Authentication/)
- Word Document: [Experiment 04 - JWT Authentication.docx](EXP%204%20-%20JWT%20Authentication/Experiment%2004%20-%20JWT%20Authentication.docx)
- PDF Document: [Experiment 04 - JWT Authentication.pdf](EXP%204%20-%20JWT%20Authentication/Experiment%2004%20-%20JWT%20Authentication.pdf)
- README: [EXP 4 README](EXP%204%20-%20JWT%20Authentication/README.md)
- Output Screenshots: [EXP 4 OUTPUT](EXP%204%20-%20JWT%20Authentication/OUTPUT/)

### EXP 5 – Form Validation and Error Handling
- Folder: [EXP 5 - Form Validation and Error Handling](EXP%205%20-%20Form%20Validation%20and%20Error%20Handling/)
- Word Document: [Experiment 05 - Form Validation and Error Handling.docx](EXP%205%20-%20Form%20Validation%20and%20Error%20Handling/Experiment%2005%20-%20Form%20Validation%20and%20Error%20Handling.docx)
- PDF Document: [Experiment 05 - Form Validation and Error Handling.pdf](EXP%205%20-%20Form%20Validation%20and%20Error%20Handling/Experiment%2005%20-%20Form%20Validation%20and%20Error%20Handling.pdf)
- README: [EXP 5 README](EXP%205%20-%20Form%20Validation%20and%20Error%20Handling/README.md)
- Output Screenshots: [EXP 5 OUTPUT](EXP%205%20-%20Form%20Validation%20and%20Error%20Handling/OUTPUT/)

### EXP 6 – Connecting Frontend with Backend (Full-Stack Application)
- Folder: [EXP 6 - Connecting Frontend with Backend](EXP%206%20-%20Connecting%20Frontend%20with%20Backend/)
- Word Document: [Experiment 06 - Connecting Frontend with Backend.docx](EXP%206%20-%20Connecting%20Frontend%20with%20Backend/Experiment%2006%20-%20Connecting%20Frontend%20with%20Backend.docx)
- PDF Document: [Experiment 06 - Connecting Frontend with Backend.pdf](EXP%206%20-%20Connecting%20Frontend%20with%20Backend/Experiment%2006%20-%20Connecting%20Frontend%20with%20Backend.pdf)
- README: [EXP 6 README](EXP%206%20-%20Connecting%20Frontend%20with%20Backend/README.md)
- Output Screenshots: [EXP 6 OUTPUT](EXP%206%20-%20Connecting%20Frontend%20with%20Backend/OUTPUT/)

### EXP 7 – Real-Time Web Application using WebSockets
- Folder: [EXP 7 - Real-Time Web Application using WebSockets](EXP%207%20-%20Real-Time%20Web%20Application%20using%20WebSockets/)
- Word Document: [Experiment 07 - Real-Time Web Application using WebSockets.docx](EXP%207%20-%20Real-Time%20Web%20Application using WebSockets/Experiment%2007%20-%20Real-Time%20Web%20Application%20using%20WebSockets.docx)
- PDF Document: [Experiment 07 - Real-Time Web Application using WebSockets.pdf](EXP%207%20-%20Real-Time%20Web%20Application%20using%20WebSockets/Experiment%2007%20-%20Real-Time%20Web%20Application%20using%20WebSockets.pdf)
- README: [EXP 7 README](EXP%207%20-%20Real-Time%20Web%20Application%20using%20WebSockets/README.md)
- Output Screenshots: [EXP 7 OUTPUT](EXP%207%20-%20Real-Time%20Web%20Application%20using%20WebSockets/OUTPUT/)
