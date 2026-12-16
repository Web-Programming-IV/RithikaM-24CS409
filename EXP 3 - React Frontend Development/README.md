# Experiment 03 – Building the Frontend with React

## Aim
To develop an interactive, modular, and responsive React.js frontend for the CampusRide application with reusable UI components, role-specific dashboards, live backend API integration, and interactive route maps.

## Description
Experiment 3 delivers the complete CampusRide React user interface across all four roles (Student, Faculty, Driver, Admin). It features reusable components (`DashboardLayout`, `MetricCard`, `StatusBadge`, `FeedbackBanner`, `EmptyState`, `BusMap`, `BusSchedulePanel`), responsive sidebar navigation with mobile drawer support, Leaflet/OpenStreetMap route visualization, and dynamic bus management connected to the Express/MongoDB Bus API.

## Features Implemented
- Professional CampusRide landing page and 4-role selector
- Reusable UI component library with loading, empty, error, and success states
- Interactive Leaflet + OpenStreetMap route and stop map (`BusMap.jsx`)
- **Student Dashboard**: Assigned bus, ETA, stop timeline, schedule search/filter, commute requests & class advisor lateness alert UI
- **Faculty Dashboard**: Shuttle overview, route stops, map tracker, schedule, messages & issue reporting
- **Driver Dashboard**: Trip start/end controls, GPS location preview, passenger roster, pickup/absence alerts, delay/breakdown broadcast
- **Admin Dashboard**: Fleet metrics, live MongoDB Bus CRUD (`POST`/`PUT`/`DELETE /api/buses`), allocations & service report summary
- Responsive desktop, tablet, and mobile drawer layout

## Folder Structure
```text
EXP 3 - React Frontend Development/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BusMap.jsx
│   │   │   ├── BusSchedulePanel.jsx
│   │   │   ├── DashboardLayout.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── FeedbackBanner.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── MetricCard.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── data/campusSampleData.js
│   │   ├── pages/dashboards/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── DriverDashboard.jsx
│   │   │   ├── FacultyDashboard.jsx
│   │   │   └── StudentDashboard.jsx
│   │   ├── pages/ (Welcome, RoleSelection, Login, Dashboard.css)
│   │   ├── styles/global.css
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── OUTPUT/
├── Experiment 03 - React Frontend Development.docx
└── README.md
```

## Software Requirements
- Node.js & npm
- Running CampusRide Bus REST API (e.g., `EXP 2 - REST API Development/backend` on port `5001`)

## Installation Commands
```powershell
cd "EXP 3 - React Frontend Development/frontend"
npm install
```

## Execution Commands
Start the Experiment 2 backend on port `5001`, then run the Experiment 3 React frontend:
```powershell
# Terminal 1 (Backend API from EXP 2)
cd "EXP 2 - REST API Development/backend"
npm run dev

# Terminal 2 (EXP 3 React Frontend)
cd "EXP 3 - React Frontend Development/frontend"
npm run dev
```

## OUTPUT SCREENSHOTS
1. [Landing Page](OUTPUT/01-Landing-Page.png)
2. [Role Selection](OUTPUT/02-Role-Selection.png)
3. [Student Dashboard](OUTPUT/03-Student-Dashboard.png)
4. [API Data Display](OUTPUT/04-API-Data-Display.png)
5. [Faculty Dashboard](OUTPUT/05-Faculty-Dashboard.png)
6. [Driver Dashboard](OUTPUT/06-Driver-Dashboard.png)
7. [Admin Dashboard](OUTPUT/07-Admin-Dashboard.png)
8. [Responsive UI](OUTPUT/08-Responsive-UI.png)

## Result
The CampusRide Experiment 3 React frontend was successfully implemented, integrated with the live MongoDB Bus API, and verified across desktop and mobile viewports for all four campus roles.
