# Experiment 06 – Connecting Frontend with Backend (Full-Stack Application)

## Aim
To connect the CampusRide React frontend with the Node.js/Express backend APIs and MongoDB database across Student Not Travelling Today notices, Driver Morning Attendance, Faculty Evening Attendance and Departure Confirmation, Faculty Leave Requests, and Admin Temporary Faculty Replacement workflows without hardcoded sample data.

## Description
Experiment 6 connects every CampusRide dashboard screen to live Express REST APIs, Socket.IO real-time updates, and MongoDB collections (`User`, `Bus`, `Trip`, `Attendance`, `StudentTravelNotice`, `FacultyLeaveRequest`, and `FacultyTemporaryAssignment`).

## Features Implemented
- **Student – Not Travelling Today**: Submit daily absence notice with 6 structured reasons (`Personal Reason`, `Sick / Health Reason`, `College Leave`, `Family Function`, `Online Class`, `Other`), view notice history, and edit or cancel before cutoff time. Notices remain separate from final attendance.
- **Driver – Morning Attendance**: Start morning trip, load assigned students from MongoDB, search by name or register number, view separate `Not Travelling Today` notices, verify physical boarding, mark `PRESENT` (with bus capacity enforcement) or `ABSENT / NO SHOW`, and submit morning attendance.
- **Faculty – Evening Attendance & Leave Requests**: Start evening trip, physically verify and mark evening boarding, confirm attendance and authorize departure (notifying the driver), and submit date-range Leave / Unavailability requests (`PENDING` status) with history.
- **Admin – Faculty Leave Replacement & Audited Overrides**: Review pending faculty leave requests, approve/reject, assign conflict-free replacement faculty in a separate `FacultyTemporaryAssignment` collection (preserving permanent bus faculty assignments), and perform audited attendance overrides requiring a mandatory reason.

## Folder Structure
```text
EXP 6 - Connecting Frontend with Backend/
├── backend/
│   ├── middleware/authMiddleware.js
│   ├── models/
│   │   ├── Attendance.js
│   │   ├── Bus.js
│   │   ├── CommuteRequest.js
│   │   ├── FacultyLeaveRequest.js
│   │   ├── FacultyTemporaryAssignment.js
│   │   ├── Notification.js
│   │   ├── StudentTravelNotice.js
│   │   ├── Trip.js
│   │   └── User.js
│   ├── routes/
│   │   ├── attendanceRoutes.js
│   │   ├── authRoutes.js
│   │   ├── busRoutes.js
│   │   ├── facultyLeaveRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── reportRoutes.js
│   │   ├── requestRoutes.js
│   │   └── travelNoticeRoutes.js
│   ├── scripts/seedData.js
│   ├── utils/validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/ (BusMap.jsx, BusSchedulePanel.jsx, ConfirmDialog.jsx, DashboardLayout.jsx, EmptyState.jsx, FeedbackBanner.jsx, Footer.jsx, JwtAccessPanel.jsx, MetricCard.jsx, Navbar.jsx, StatusBadge.jsx)
│   │   ├── pages/dashboards/ (AdminDashboard.jsx, DriverDashboard.jsx, FacultyDashboard.jsx, StudentDashboard.jsx)
│   │   ├── services/campusrideService.js
│   │   ├── utils/ (apiClient.js, validators.js)
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── OUTPUT/
├── Experiment 06 - Connecting Frontend with Backend.docx
├── Experiment 06 - Connecting Frontend with Backend.pdf
└── README.md
```

## Software Requirements
- Node.js (v18+ / v24 tested) & npm
- MongoDB Server running on `127.0.0.1:27017`
- Modern Web Browser (Google Chrome / Edge)

## Installation Commands
```powershell
cd "EXP 6 - Connecting Frontend with Backend/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install

cd "../frontend"
npm install
```

## Execution Commands
```powershell
# Terminal 1 (Backend + Socket.IO)
cd "EXP 6 - Connecting Frontend with Backend/backend"
npm run seed
npm run dev

# Terminal 2 (Frontend)
cd "EXP 6 - Connecting Frontend with Backend/frontend"
npm run dev
```
Open `http://localhost:5173/` in your browser. Seeded accounts (`Password123!`):
- Student: `student@campusride.edu` (Reg No: `24CS409`, Bus `CR-08`)
- Driver: `driver@campusride.edu` (Bus `CR-08`)
- Faculty (Permanent `CR-08`): `faculty@campusride.edu`
- Replacement Faculty: `mohan.faculty@campusride.edu`, `kavitha.faculty@campusride.edu`
- Admin: `admin@campusride.edu`

## API Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| POST / GET / PUT / DELETE | `/api/travel-notices` | Submit, view, edit, cancel before cutoff, and fetch bus-wise travel notices |
| POST / GET | `/api/attendance/trips/start` & `/api/attendance/trip` | Start Morning/Evening trips, fetch assigned students, search by name/register number |
| POST / PUT | `/api/attendance/mark` | Mark `PRESENT` (requires physical verification + capacity check) or `ABSENT / NO SHOW` & audited overrides |
| POST | `/api/attendance/trips/:tripId/submit` | Driver morning attendance submission |
| POST | `/api/attendance/trips/:tripId/confirm-departure` | Faculty evening departure authorization |
| POST / GET | `/api/faculty-leaves` & `/my` & `/pending` | Faculty leave requests and admin pending queue |
| GET / POST | `/api/faculty-leaves/available-replacements` & `/:id/decision` | Find available faculty and create separate temporary assignments |
| GET | `/api/reports/summary` | Live MongoDB bus, attendance, notice, and leave summary |

## OUTPUT SCREENSHOTS
1. [Student Not Travelling Today](OUTPUT/01-Student-Not-Travelling.png)
2. [Driver Morning Attendance](OUTPUT/02-Driver-Morning-Attendance.png)
3. [Faculty Evening Attendance and Departure](OUTPUT/03-Faculty-Evening-Attendance.png)
4. [Faculty Leave Request](OUTPUT/04-Faculty-Leave-Request.png)
5. [Admin Leave Approval and Replacement](OUTPUT/05-Admin-Leave-Replacement.png)
6. [Admin Audited Attendance Override](OUTPUT/06-Admin-Attendance-Override.png)
7. [Logout and Login Persistence](OUTPUT/07-Persistence-Driver-View.png)
8. [MongoDB Collections and API Summary](OUTPUT/08-MongoDB-FullStack-Summary.png)

## Result
The CampusRide Experiment 6 full-stack application was successfully implemented and verified end-to-end across React frontend, Express/Socket.IO APIs, and MongoDB for all attendance, travel notice, leave request, and temporary replacement workflows.
