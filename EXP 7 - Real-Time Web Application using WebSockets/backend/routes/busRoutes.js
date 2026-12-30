import express from "express";
import mongoose from "mongoose";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Bus from "../models/Bus.js";
import Notification from "../models/Notification.js";
import {
  busRoom,
  emitAuthorizedNotification,
  grantAdminBusRoom,
  roleRoom,
} from "../socket/socketServer.js";

const router = express.Router();

const editableFields = [
  "busNumber",
  "route",
  "departureTime",
  "arrivalTime",
  "status",
  "nextStop",
  "driverName",
  "driverEmail",
  "capacity",
  "etaMinutes",
  "replacementBusNumber",
  "stops",
];

function readBusInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }
  const input = {};
  for (const field of editableFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }
    if (field === "capacity" || field === "etaMinutes") {
      const numeric = Number(body[field]);
      if (Number.isNaN(numeric)) {
        return { error: `${field} must be a valid number.` };
      }
      input[field] = numeric;
      continue;
    }
    if (field === "stops") {
      if (!Array.isArray(body.stops)) {
        return { error: "stops must be an array of stop objects." };
      }
      input.stops = body.stops;
      continue;
    }
    if (typeof body[field] !== "string") {
      return { error: `${field} must be a string.` };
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
      const parsed = readBusInput(request.body);
      if (parsed.error) {
        return response.status(400).json({ message: parsed.error });
      }
      const bus = await Bus.create(parsed.input);
      const io = request.app.get("io");
      if (io) {
        await grantAdminBusRoom(io, bus.busNumber);
        io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("busUpdated", bus);
      }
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
      const parsed = readBusInput(request.body);
      if (parsed.error || Object.keys(parsed.input).length === 0) {
        return response.status(400).json({
          message: parsed.error || "Provide valid bus fields to update.",
        });
      }
      const bus = await Bus.findByIdAndUpdate(request.params.id, parsed.input, {
        returnDocument: "after",
        runValidators: true,
      });
      if (!bus) {
        return response.status(404).json({ message: "Bus was not found." });
      }
      const io = request.app.get("io");
      io?.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("busUpdated", bus);
      return response.status(200).json(bus);
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/:id/trip",
  authenticateToken,
  authorizeRoles("Driver", "Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "The bus ID is not valid." });
      }
      const { tripActive, currentLat, currentLng, nextStop, status, etaMinutes } =
        request.body || {};

      const bus = await Bus.findById(request.params.id);
      if (!bus) {
        return response.status(404).json({ message: "Bus was not found." });
      }

      const wasActive = bus.tripActive;
      if (typeof tripActive === "boolean") {
        bus.tripActive = tripActive;
      }
      if (typeof currentLat === "number" && typeof currentLng === "number") {
        bus.currentLat = currentLat;
        bus.currentLng = currentLng;
      }
      if (typeof nextStop === "string" && nextStop.trim()) {
        bus.nextStop = nextStop.trim();
      }
      if (typeof status === "string" && status.trim()) {
        bus.status = status.trim();
      }
      if (typeof etaMinutes === "number" && etaMinutes > 0) {
        bus.etaMinutes = etaMinutes;
      }

      await bus.save();
      const io = request.app.get("io");
      if (io) {
        io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("busUpdated", bus);
        if (typeof tripActive === "boolean" && tripActive !== wasActive) {
          const tripEvent = tripActive ? "trip:started" : "trip:ended";
          io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit(tripEvent, {
            busNumber: bus.busNumber,
            tripActive,
            status: bus.status,
          });
          io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("trip:statusUpdated", {
            busNumber: bus.busNumber,
            tripActive,
            status: bus.status,
          });
        }
      }

      if (typeof tripActive === "boolean" && tripActive !== wasActive) {
        const notice = await Notification.create({
          title: tripActive
            ? `Bus ${bus.busNumber} trip started`
            : `Bus ${bus.busNumber} trip completed`,
          detail: tripActive
            ? `${bus.route} is now active. Next stop: ${bus.nextStop}.`
            : `${bus.busNumber} has completed its scheduled campus trip.`,
          category: tripActive ? "trip_start" : "trip_end",
          targetRole: "All",
          busNumber: bus.busNumber,
          createdByName: request.user.name,
        });
        emitAuthorizedNotification(io, notice);
      }

      return response.status(200).json({
        message: "Trip telemetry updated.",
        bus,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/:id/replacement",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "The bus ID is not valid." });
      }
      const { replacementBusNumber, reason } = request.body || {};
      if (!replacementBusNumber || typeof replacementBusNumber !== "string") {
        return response.status(400).json({
          message: "Replacement bus number is required.",
        });
      }

      const bus = await Bus.findByIdAndUpdate(
        request.params.id,
        {
          replacementBusNumber: replacementBusNumber.trim().toUpperCase(),
          status: "Delayed",
        },
        { returnDocument: "after", runValidators: true },
      );

      if (!bus) {
        return response.status(404).json({ message: "Bus was not found." });
      }

      const notice = await Notification.create({
        title: `Replacement bus assigned for ${bus.busNumber}`,
        detail: `${bus.replacementBusNumber} will cover ${bus.route}. ${
          reason ? `Note: ${reason}` : "Board at your usual stop."
        }`,
        category: "replacement",
        targetRole: "All",
        busNumber: bus.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      if (io) {
        io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("busUpdated", bus);
        emitAuthorizedNotification(io, notice);
      }

      return response.status(200).json({
        message: `Assigned replacement bus ${bus.replacementBusNumber}.`,
        bus,
      });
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
      request.app
        .get("io")
        ?.to(busRoom(bus.busNumber))
        .to(roleRoom("Admin"))
        .emit("busDeleted", { id: bus._id.toString(), busNumber: bus.busNumber });
      return response.status(200).json({ message: "Bus deleted successfully.", bus });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
