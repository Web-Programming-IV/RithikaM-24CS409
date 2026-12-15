import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import busRoutes from "./routes/busRoutes.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 5001;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({ origin: frontendUrl }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  const databaseState = mongoose.connection.readyState;
  const database =
    databaseState === 1
      ? "connected"
      : databaseState === 2
        ? "connecting"
        : "disconnected";

  response.status(200).json({
    status: database === "connected" ? "ok" : "degraded",
    service: "CampusRide API",
    database,
    message:
      database === "connected"
        ? "CampusRide API and MongoDB are connected."
        : `CampusRide API is running, but MongoDB is ${database}.`,
  });
});

app.use("/api/buses", (_request, response, next) => {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({
      message:
        "Bus data is unavailable because MongoDB is not connected. Check backend/.env and ensure MongoDB is running.",
    });
  }

  return next();
}, busRoutes);

app.use("/api", (_request, response) => {
  response.status(404).json({ message: "API endpoint was not found." });
});

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  if (error.code === 11000) {
    return response
      .status(409)
      .json({ message: "A bus with that bus number already exists." });
  }

  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return response.status(400).json({ message: error.message });
  }

  console.error("CampusRide API error:", error);
  return response.status(500).json({ message: "An unexpected API error occurred." });
});

const server = app.listen(port, () => {
  console.log(`CampusRide API listening at http://localhost:${port}`);

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error(
      "MONGODB_URI is not configured. Bus API requests will return HTTP 503.",
    );
    return;
  }

  mongoose
    .connect(mongoUri)
    .then(() => console.log("MongoDB connected to the CampusRide database."))
    .catch((error) => {
      console.error("MongoDB connection failed:", error.message);
    });
});

mongoose.connection.on("disconnected", () => {
  console.error("MongoDB connection was lost.");
});

server.on("error", (error) => {
  console.error("CampusRide API could not start:", error.message);
  process.exitCode = 1;
});
