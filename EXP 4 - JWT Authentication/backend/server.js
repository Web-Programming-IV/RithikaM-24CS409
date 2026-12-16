import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import busRoutes from "./routes/busRoutes.js";
import protectedRoutes from "./routes/protectedRoutes.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 5001;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({ origin: frontendUrl }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  const readyState = mongoose.connection.readyState;
  const database =
    readyState === 1 ? "connected" : readyState === 2 ? "connecting" : "disconnected";

  response.status(200).json({
    status: database === "connected" ? "ok" : "degraded",
    service: "CampusRide Auth API (EXP 4)",
    database,
    message:
      database === "connected"
        ? "CampusRide JWT Auth API and MongoDB are connected."
        : `CampusRide API is running, but MongoDB is ${database}.`,
  });
});

function requireDatabase(_request, response, next) {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({
      message: "MongoDB is not connected. Start MongoDB and check backend/.env.",
    });
  }
  return next();
}

app.use("/api/auth", requireDatabase, authRoutes);
app.use("/api/buses", requireDatabase, busRoutes);
app.use("/api/protected", requireDatabase, protectedRoutes);

app.use("/api", (_request, response) => {
  response.status(404).json({ message: "API endpoint was not found." });
});

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ message: "The request body is not valid JSON." });
  }
  if (error.code === 11000) {
    return response.status(409).json({ message: "Duplicate record already exists." });
  }
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return response.status(400).json({ message: error.message });
  }
  console.error("CampusRide EXP 4 API error:", error);
  return response.status(500).json({ message: "An unexpected server error occurred." });
});

const server = app.listen(port, () => {
  console.log(`CampusRide EXP 4 API listening at http://localhost:${port}`);
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MONGODB_URI is not configured.");
    return;
  }
  mongoose
    .connect(mongoUri)
    .then(() => console.log(`MongoDB connected to ${mongoose.connection.name}.`))
    .catch((err) => console.error("MongoDB connection failed:", err.message));
});

server.on("error", (err) => {
  console.error("Server error:", err.message);
  process.exitCode = 1;
});
