# Experiment 07 – Real-Time Web Application using WebSockets

## Aim
To upgrade the CampusRide MERN application with bidirectional real-time communication using Socket.IO WebSockets backed by JWT handshake authentication, role- and bus-authorized server rooms, backend-authoritative passenger count synchronization, and automatic disconnect/reconnect REST resynchronization across Student, Driver, Faculty, and Admin dashboards.

## Description
Experiment 7 transforms CampusRide into an event-driven real-time web application without duplicating REST APIs or bypassing MongoDB validation. Every mutating REST API persists first in MongoDB and then emits scoped Socket.IO events strictly to authorized server-side rooms (`user:<id>`, `role:<role>`, `bus:<busNumber>`, and staff-only `bus-staff:<busNumber>`).

## Features Implemented
- **Authenticated Socket.IO Handshake (`backend/socket/socketServer.js`)**: Verifies JWTs during `io.use(...)`, queries `User` in MongoDB, attaches `socket.data.user`, rejects missing/invalid/expired tokens, and blocks client `joinRoom` / unauthorized telemetry events.
- **Role- & Bus-Scoped Privacy Rooms**: Students join `user:<id>`, `role:Student`, and `bus:<busNumber>` (receiving bus/replacement notices and their own attendance updates without seeing peer travel notices); Drivers and Faculty additionally join `bus-staff:<busNumber>`; Admins join `role:Admin` and all bus rooms.
- **Real-Time Workflow Events**:
  - Trip lifecycle: `trip:started`, `trip:ended`, `trip:statusUpdated`
  - Attendance & seat sync: `attendance:marked`, `attendance:updated`, `attendance:submitted`, `attendance:summaryUpdated`, `attendance:departureAuthorized`
  - Student travel notices: `travelNotice:created`, `travelNotice:updated`, `travelNotice:cancelled`
  - Faculty leave & cover duties: `facultyLeave:submitted`, `facultyLeave:approved`, `facultyLeave:rejected`, `facultyAssignment:created`, `facultyAssignment:updated`
  - Scoped notifications: `notification:new`
- **Backend-Authoritative Passenger Count Sync**: `buildBusAttendanceSummary()` calculates `totalStudents`, `expectedPassengers`, `actualPassengers`, `presentCount`, `absentCount`, `notTravellingCount`, `notConfirmedCount`, `remainingSeats`, and `capacity` directly from MongoDB.
- **Singleton React Socket Client (`frontend/src/services/socketService.js` & `ConnectionStatusBadge.jsx`)**: Maintains one WebSocket connection per authenticated user session, shows live connection status (`Real-Time Live`, `Connecting...`, `Reconnecting...`, `Offline`), and triggers REST resynchronization on reconnect without duplicate notifications.

## Folder Structure
```text
EXP 7 - Real-Time Web Application using WebSockets/
├── backend/
│   ├── middleware/authMiddleware.js
│   ├── models/ (Attendance, Bus, CommuteRequest, FacultyLeaveRequest, FacultyTemporaryAssignment, Notification, StudentTravelNotice, Trip, User)
│   ├── routes/ (attendanceRoutes, authRoutes, busRoutes, facultyLeaveRoutes, notificationRoutes, reportRoutes, requestRoutes, travelNoticeRoutes)
│   ├── scripts/seedData.js
│   ├── socket/socketServer.js
│   ├── utils/validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/ (BusMap.jsx, BusSchedulePanel.jsx, ConfirmDialog.jsx, ConnectionStatusBadge.jsx, DashboardLayout.jsx, EmptyState.jsx, FeedbackBanner.jsx, Footer.jsx, JwtAccessPanel.jsx, MetricCard.jsx, Navbar.jsx, StatusBadge.jsx)
│   │   ├── pages/dashboards/ (AdminDashboard.jsx, DriverDashboard.jsx, FacultyDashboard.jsx, StudentDashboard.jsx)
│   │   ├── services/ (campusrideService.js, socketService.js)
│   │   ├── utils/ (apiClient.js, validators.js)
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── OUTPUT/
├── Experiment 07 - Real-Time Web Application using WebSockets.docx
├── Experiment 07 - Real-Time Web Application using WebSockets.pdf
└── README.md
```

## Software Requirements
- Node.js (v18+ / v24 tested) & npm
- MongoDB Server running on `127.0.0.1:27017`
- Modern Web Browser (Google Chrome / Edge)

## Installation Commands
```powershell
cd "EXP 7 - Real-Time Web Application using WebSockets/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install

cd "../frontend"
npm install
```

## Execution Commands
```powershell
# Terminal 1 (Backend + Authenticated Socket.IO)
cd "EXP 7 - Real-Time Web Application using WebSockets/backend"
npm run seed
npm run dev

# Terminal 2 (Frontend)
cd "EXP 7 - Real-Time Web Application using WebSockets/frontend"
npm run dev
```
Open two or more browser windows (`http://localhost:5173/`) to observe live updates without refreshing:
- Student: `student@campusride.edu` (`Password123!`)
- Driver: `driver@campusride.edu` (`Password123!`)
- Permanent Faculty: `faculty@campusride.edu` (`Password123!`)
- Replacement Faculty: `kavitha.faculty@campusride.edu` (`Password123!`)
- Admin: `admin@campusride.edu` (`Password123!`)

## API & WebSocket Endpoints
| Channel / Route | Name | Purpose |
|---|---|---|
| Socket Auth | `io.use(jwtVerify)` | Verifies JWT handshake & derives authorized rooms from MongoDB |
| Trip Events | `trip:started`, `trip:ended`, `trip:statusUpdated` | Live trip status synchronization across authorized dashboards |
| Attendance Events | `attendance:marked`, `attendance:updated`, `attendance:submitted`, `attendance:summaryUpdated`, `attendance:departureAuthorized` | Live boarding updates, 9-field count sync, and driver departure confirmation |
| Notice & Leave Events | `travelNotice:*`, `facultyLeave:*`, `facultyAssignment:*`, `notification:new` | Real-time notice/leave workflows, dynamic replacement rooms, and alerts |
| REST End Trip | `POST /api/attendance/trips/:tripId/end` | Completes trip in MongoDB and broadcasts `trip:ended` |

## OUTPUT SCREENSHOTS
1. [Test 1 – Student & Driver Live Travel Notice](OUTPUT/01-Realtime-Student-Driver-Notice.png)
2. [Test 2 – Driver Morning Attendance & Live Seat Sync](OUTPUT/02-Realtime-Driver-Attendance-Sync.png)
3. [Test 3 – Faculty Evening Departure Authorization](OUTPUT/03-Realtime-Faculty-Departure-Auth.png)
4. [Test 4 – Faculty Leave Alert to Admin](OUTPUT/04-Realtime-Faculty-Leave-Alert.png)
5. [Test 5a – Temporary Replacement Broadcast to Cover Faculty](OUTPUT/05-Realtime-Replacement-Broadcast.png)
6. [Test 5b – Multi-Session Student Live View](OUTPUT/06-MultiSession-Student-LiveView.png)
7. [Test 6 – WebSocket Offline/Reconnect Synchronization](OUTPUT/07-WebSocket-Reconnect-Sync.png)
8. [Socket.IO & MongoDB Multi-Session Summary](OUTPUT/08-MongoDB-WebSocket-Summary.png)

## Result
CampusRide Experiment 7 was successfully completed with JWT-authenticated Socket.IO WebSockets, role- and bus-scoped authorization rooms, real-time passenger count synchronization, live multi-dashboard event propagation, and resilient offline/reconnect recovery across simultaneous browser sessions.
