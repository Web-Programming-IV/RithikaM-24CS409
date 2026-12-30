import express from "express";
import mongoose from "mongoose";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import CommuteRequest, { REQUEST_TYPES } from "../models/CommuteRequest.js";
import { busStaffRoom, roleRoom, userRoom } from "../socket/socketServer.js";
import { isValidEmail } from "../utils/validators.js";

const router = express.Router();

router.get("/", authenticateToken, async (request, response, next) => {
  try {
    let filter = {};
    if (request.user.role === "Student" || request.user.role === "Faculty") {
      filter = { userId: request.user.id };
    } else if (request.user.role === "Driver") {
      filter = {
        busNumber: request.user.assignedBusNumber,
        type: {
          $in: [
            "Pickup Request",
            "Absence / Not Travelling",
            "Class Advisor Lateness Alert",
          ],
        },
      };
    }

    const items = await CommuteRequest.find(filter).sort({ createdAt: -1 }).limit(50);
    return response.status(200).json(items);
  } catch (error) {
    return next(error);
  }
});

router.post("/", authenticateToken, async (request, response, next) => {
  try {
    const { type, busNumber, stopName, advisorEmail, message } = request.body || {};
    const errors = {};

    if (!type || !REQUEST_TYPES.includes(type)) {
      errors.type = "Select a valid request category.";
    }
    if (!message || typeof message !== "string" || message.trim().length < 5) {
      errors.message = "Please enter at least 5 characters describing your request.";
    }
    if (type === "Class Advisor Lateness Alert") {
      if (!advisorEmail || !isValidEmail(advisorEmail)) {
        errors.advisorEmail = "Enter a valid class advisor email address.";
      }
    } else if (
      (type === "Pickup Request" || type === "Absence / Not Travelling") &&
      (!stopName || typeof stopName !== "string" || stopName.trim().length < 2)
    ) {
      errors.stopName = "Please enter your boarding stop name.";
    }

    if (Object.keys(errors).length > 0) {
      return response.status(400).json({
        message: Object.values(errors)[0],
        errors,
      });
    }

    const created = await CommuteRequest.create({
      userId: request.user.id,
      userName: request.user.name,
      userEmail: request.user.email,
      userRole: request.user.role,
      type,
      busNumber: (busNumber || request.user.assignedBusNumber || "CR-08").toUpperCase(),
      stopName: stopName ? stopName.trim() : request.user.primaryStop || "",
      advisorEmail: advisorEmail ? advisorEmail.trim().toLowerCase() : "",
      message: message.trim(),
    });

    const io = request.app.get("io");
    io?.to(busStaffRoom(created.busNumber))
      .to(roleRoom("Admin"))
      .to(userRoom(created.userId))
      .emit("requestCreated", created);
    return response.status(201).json(created);
  } catch (error) {
    return next(error);
  }
});

router.patch(
  "/:id",
  authenticateToken,
  authorizeRoles("Driver", "Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "Invalid request ID." });
      }
      const { status } = request.body || {};
      if (!["Pending", "Reviewed", "Resolved"].includes(status)) {
        return response.status(400).json({
          message: "Status must be Pending, Reviewed, or Resolved.",
        });
      }

      const updated = await CommuteRequest.findByIdAndUpdate(
        request.params.id,
        { status },
        { returnDocument: "after", runValidators: true },
      );
      if (!updated) {
        return response.status(404).json({ message: "Request not found." });
      }
      return response.status(200).json(updated);
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
