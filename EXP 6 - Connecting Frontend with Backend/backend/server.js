import http from "node:http";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import { Server as SocketIOServer } from "socket.io";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import busRoutes from "./routes/busRoutes.js";
import facultyLeaveRoutes from "./routes/facultyLeaveRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import travelNoticeRoutes from "./routes/travelNoticeRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const port = Number(process.env.PORT) || 5001;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

const io = new SocketIOServer(server, {
  cors: { origin: frontendUrl, methods: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
});
app.set("io", io);

io.on("connection", (socket) => {
  socket.on("driverLocationPing", (payload) => {
    if (payload && typeof payload.busNumber === "string") {
      io.emit("busLocationPing", payload);
    }
  });
});

app.use(cors({ origin: frontendUrl }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  const readyState = mongoose.connection.readyState;
  const database =
    readyState === 1 ? "connected" : readyState === 2 ? "connecting" : "disconnected";

  response.status(200).json({
    status: database === "connected" ? "ok" : "degraded",
    service: "CampusRide Full-Stack API (EXP 6)",
    database,
    message:
      database === "connected"
        ? "CampusRide Attendance & Leave API, Socket.IO, and MongoDB are connected."
        : `CampusRide API is running, but MongoDB is ${database}.`,
  });
});

function requireDatabase(_request, response, next) {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({
      message: "MongoDB is unavailable. Ensure MongoDB is running and check backend/.env.",
    });
  }
  return next();
}

app.use("/api/auth", requireDatabase, authRoutes);
app.use("/api/buses", requireDatabase, busRoutes);
app.use("/api/notifications", requireDatabase, notificationRoutes);
app.use("/api/requests", requireDatabase, requestRoutes);
app.use("/api/reports", requireDatabase, reportRoutes);
app.use("/api/travel-notices", requireDatabase, travelNoticeRoutes);
app.use("/api/attendance", requireDatabase, attendanceRoutes);
app.use("/api/faculty-leaves", requireDatabase, facultyLeaveRoutes);

app.use("/api", (_request, response) => {
  response.status(404).json({ message: "API endpoint was not found." });
});

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ message: "Invalid JSON payload." });
  }
  if (error.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || {})[0] || "record";
    return response.status(409).json({
      message: `A record with that ${duplicateField} already exists.`,
      errors: { [duplicateField]: `This ${duplicateField} is already registered.` },
    });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const errors = {};
    for (const [key, detail] of Object.entries(error.errors)) {
      errors[key] = detail.message;
    }
    return response.status(400).json({
      message: Object.values(errors)[0] || error.message,
      errors,
    });
  }
  if (error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ message: "Invalid record identifier format." });
  }
  console.error("CampusRide EXP 6 server error:", error);
  return response.status(500).json({
    message: "An unexpected server error occurred. Please try again.",
  });
});

server.listen(port, () => {
  console.log(`CampusRide EXP 6 API + Socket.IO listening at http://localhost:${port}`);
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MONGODB_URI is missing.");
    return;
  }
  mongoose
    .connect(mongoUri)
    .then(() => console.log(`MongoDB connected to ${mongoose.connection.name}.`))
    .catch((err) => console.error("MongoDB connection failed:", err.message));
});

server.on("error", (err) => {
  console.error("Server failed to start:", err.message);
  process.exitCode = 1;
});
