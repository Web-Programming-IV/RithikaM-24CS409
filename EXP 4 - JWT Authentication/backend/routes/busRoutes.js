import express from "express";
import mongoose from "mongoose";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Bus from "../models/Bus.js";

const router = express.Router();
const busFields = [
  "busNumber",
  "route",
  "departureTime",
  "arrivalTime",
  "status",
  "nextStop",
];

function readBusInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "The request body must be a JSON object." };
  }
  const input = {};
  for (const field of busFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }
    if (typeof body[field] !== "string" || body[field].trim().length === 0) {
      return { error: `${field} must be a non-empty string.` };
    }
    input[field] = body[field].trim();
  }
  return { input };
}

router.get("/", authenticateToken, async (_request, response, next) => {
  try {
    const buses = await Bus.find().sort({ busNumber: 1 });
    return response.status(200).json(buses);
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", authenticateToken, async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ message: "The bus ID is not valid." });
    }
    const bus = await Bus.findById(request.params.id);
    if (!bus) {
      return response.status(404).json({ message: "Bus was not found." });
    }
    return response.status(200).json(bus);
  } catch (error) {
    return next(error);
  }
});

router.post(
  "/",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      const result = readBusInput(request.body);
      if (result.error) {
        return response.status(400).json({ message: result.error });
      }
      const bus = await Bus.create(result.input);
      return response.status(201).json(bus);
    } catch (error) {
      return next(error);
    }
  },
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("Admin", "Driver"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "The bus ID is not valid." });
      }
      const result = readBusInput(request.body);
      if (result.error || Object.keys(result.input).length === 0) {
        return response
          .status(400)
          .json({ message: result.error || "Provide valid bus fields to update." });
      }
      const bus = await Bus.findByIdAndUpdate(request.params.id, result.input, {
        returnDocument: "after",
        runValidators: true,
      });
      if (!bus) {
        return response.status(404).json({ message: "Bus was not found." });
      }
      return response.status(200).json(bus);
    } catch (error) {
      return next(error);
    }
  },
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "The bus ID is not valid." });
      }
      const bus = await Bus.findByIdAndDelete(request.params.id);
      if (!bus) {
        return response.status(404).json({ message: "Bus was not found." });
      }
      return response.status(200).json({ message: "Bus deleted successfully.", bus });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
