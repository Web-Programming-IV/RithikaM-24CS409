# Experiment 04 – User Authentication with JWT

## Aim
To implement secure user registration, password hashing with `bcryptjs`, JSON Web Token (JWT) authentication, protected API routes, and role-based access control (RBAC) in CampusRide.

## Description
Experiment 4 adds a `User` MongoDB model, `bcryptjs` password hashing, `jsonwebtoken` signing/verification, Express authentication and role-authorization middleware, and React JWT session management across Student, Faculty, Driver, and Admin roles.

## Features Implemented
- `User` MongoDB model supporting `Student`, `Faculty`, `Driver`, and `Admin` roles
- Secure user registration (`POST /api/auth/register`) with `bcryptjs` password hashing (10 salt rounds)
- Credential + role verification login (`POST /api/auth/login`) returning signed JWTs
- `authenticateToken` and `authorizeRoles` Express middleware
- Protected API routes (`/api/auth/me`, `/api/buses`, `/api/protected/student|faculty|driver|admin`)
- Unauthorized (`401`) and role-forbidden (`403`) rejection handling
- React Bearer token API client (`apiClient.js`), session validation on load, logout, and in-app RBAC verifier (`JwtAccessPanel.jsx`)

## Folder Structure
```text
EXP 4 - JWT Authentication/
├── backend/
│   ├── middleware/authMiddleware.js
│   ├── models/ (Bus.js, User.js)
│   ├── routes/ (authRoutes.js, busRoutes.js, protectedRoutes.js)
│   ├── scripts/seedData.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/JwtAccessPanel.jsx
│   │   ├── utils/apiClient.js
│   │   ├── pages/ (Login.jsx, RoleSelection.jsx, dashboards/*)
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── OUTPUT/
├── Experiment 04 - JWT Authentication.docx
└── README.md
```

## Software Requirements
- Node.js & npm
- MongoDB Server running on `127.0.0.1:27017`

## Installation Commands
```powershell
cd "EXP 4 - JWT Authentication/backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install

cd "../frontend"
npm install
```

## Execution Commands
```powershell
# Terminal 1 (Backend)
cd "EXP 4 - JWT Authentication/backend"
npm run seed
npm run dev

# Terminal 2 (Frontend)
cd "EXP 4 - JWT Authentication/frontend"
npm run dev
```

## API Endpoints
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated (JWT) |
| GET | `/api/buses` | Authenticated (JWT) |
| POST / DELETE | `/api/buses` | Admin Role Only |
| GET | `/api/protected/:role` | Matching Role Only (`403` otherwise) |

## OUTPUT SCREENSHOTS
1. [Registration](OUTPUT/01-Registration.png)
2. [Successful Login](OUTPUT/02-Successful-Login.png)
3. [Password Hashing](OUTPUT/03-Password-Hashing.png)
4. [JWT Token](OUTPUT/04-JWT-Token.png)
5. [Protected Route](OUTPUT/05-Protected-Route.png)
6. [Unauthorized Access](OUTPUT/06-Unauthorized-Access.png)
7. [Role-Based Access](OUTPUT/07-Role-Based-Access.png)

## Result
Secure JWT authentication, bcryptjs password encryption, protected API routes, unauthorized access rejection, and role-based dashboard access were successfully implemented and verified.
