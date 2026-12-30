import express from "express";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import FacultyTemporaryAssignment from "../models/FacultyTemporaryAssignment.js";
import Notification from "../models/Notification.js";
import { emitAuthorizedNotification } from "../socket/socketServer.js";
import { getTodayDateString } from "../utils/validators.js";

const router = express.Router();

router.get("/", authenticateToken, async (request, response, next) => {
  try {
    const filter = {
      targetRole: { $in: ["All", request.user.role] },
    };

    if (request.user.role !== "Admin") {
      const allowedBuses = ["ALL"];
      if (request.user.assignedBusNumber) {
        allowedBuses.push(request.user.assignedBusNumber.toUpperCase());
      }
      if (request.user.role === "Faculty") {
        const today = getTodayDateString();
        const duties = await FacultyTemporaryAssignment.find({
          replacementFaculty: request.user.id,
          status: "ACTIVE",
          startDate: { $lte: today },
          endDate: { $gte: today },
        }).lean();
        for (const d of duties) {
          allowedBuses.push(d.busNumber.toUpperCase());
        }
      }
      filter.busNumber = { $in: Array.from(new Set(allowedBuses)) };
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(40);
    return response.status(200).json(notifications);
  } catch (error) {
    return next(error);
  }
});

router.post(
  "/",
  authenticateToken,
  authorizeRoles("Driver", "Admin", "Faculty"),
  async (request, response, next) => {
    try {
      const { title, detail, category, targetRole, busNumber } = request.body || {};
      const errors = {};
      if (!title || typeof title !== "string" || title.trim().length < 3) {
        errors.title = "Notification title must be at least 3 characters.";
      }
      if (!detail || typeof detail !== "string" || detail.trim().length < 5) {
        errors.detail = "Notification details must be at least 5 characters.";
      }
      if (Object.keys(errors).length > 0) {
        return response.status(400).json({
          message: Object.values(errors)[0],
          errors,
        });
      }

      const notice = await Notification.create({
        title: title.trim(),
        detail: detail.trim(),
        category: category || "general",
        targetRole: targetRole || "All",
        busNumber: busNumber || request.user.assignedBusNumber || "ALL",
        createdByName: request.user.name,
      });

      emitAuthorizedNotification(request.app.get("io"), notice);
      return response.status(201).json(notice);
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
