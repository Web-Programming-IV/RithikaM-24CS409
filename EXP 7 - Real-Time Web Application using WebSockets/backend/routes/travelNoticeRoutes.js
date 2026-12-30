import express from "express";
import mongoose from "mongoose";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Bus from "../models/Bus.js";
import FacultyTemporaryAssignment from "../models/FacultyTemporaryAssignment.js";
import Notification from "../models/Notification.js";
import Attendance from "../models/Attendance.js";
import StudentTravelNotice, {
  TRAVEL_NOTICE_REASONS,
} from "../models/StudentTravelNotice.js";
import User from "../models/User.js";
import {
  buildBusAttendanceSummary,
  busStaffRoom,
  emitAuthorizedNotification,
  roleRoom,
  userRoom,
} from "../socket/socketServer.js";
import { getTodayDateString, isValidDateString } from "../utils/validators.js";

const router = express.Router();

function computeCutoffDate(serviceDate) {
  const configuredHour = Number(process.env.NOTICE_CUTOFF_HOUR);
  const hour = Number.isFinite(configuredHour)
    ? Math.min(23, Math.max(0, configuredHour))
    : 23;
  const [y, m, d] = serviceDate.split("-").map(Number);
  return new Date(y, m - 1, d, hour, 59, 59, 999);
}

function attachEditableFlag(noticeDoc) {
  const obj = typeof noticeDoc.toObject === "function" ? noticeDoc.toObject() : noticeDoc;
  return {
    ...obj,
    isEditable: obj.status === "ACTIVE" && new Date() <= new Date(obj.cutoffAt),
  };
}

async function resolveAuthorizedBusNumbers(user, dateStr) {
  if (user.role === "Admin") {
    return null; // Admin can view any bus
  }
  const allowed = new Set();
  if (user.assignedBusNumber) {
    allowed.add(user.assignedBusNumber.toUpperCase());
  }
  if (user.role === "Faculty") {
    const tempAssignments = await FacultyTemporaryAssignment.find({
      replacementFaculty: user.id,
      status: "ACTIVE",
      startDate: { $lte: dateStr },
      endDate: { $gte: dateStr },
    }).lean();
    for (const item of tempAssignments) {
      allowed.add(item.busNumber.toUpperCase());
    }
  }
  return allowed;
}

router.post(
  "/",
  authenticateToken,
  authorizeRoles("Student"),
  async (request, response, next) => {
    try {
      const { serviceDate, reason, message } = request.body || {};
      const errors = {};

      const targetDate = (serviceDate || getTodayDateString()).trim();
      if (!isValidDateString(targetDate)) {
        errors.serviceDate = "Select a valid date (YYYY-MM-DD).";
      } else if (targetDate < getTodayDateString()) {
        errors.serviceDate = "Cannot submit a Not Travelling notice for a past date.";
      }

      if (!reason || !TRAVEL_NOTICE_REASONS.includes(reason)) {
        errors.reason = "Select a valid reason for not travelling.";
      }

      if (message && typeof message === "string" && message.trim().length > 400) {
        errors.message = "Message cannot exceed 400 characters.";
      }

      if (Object.keys(errors).length > 0) {
        return response.status(400).json({
          message: Object.values(errors)[0],
          errors,
        });
      }

      const cutoffAt = computeCutoffDate(targetDate);
      if (new Date() > cutoffAt) {
        return response.status(400).json({
          message: `The submission cutoff time (${cutoffAt.toLocaleTimeString()}) for ${targetDate} has passed.`,
        });
      }

      const bus = await Bus.findOne({
        busNumber: request.user.assignedBusNumber,
      });
      if (!bus) {
        return response.status(404).json({
          message: `Assigned bus ${request.user.assignedBusNumber} was not found.`,
        });
      }

      const existing = await StudentTravelNotice.findOne({
        student: request.user.id,
        serviceDate: targetDate,
        status: "ACTIVE",
      });
      if (existing) {
        return response.status(409).json({
          message: `You already submitted an active Not Travelling notice for ${targetDate}. Edit or cancel it instead.`,
        });
      }

      const created = await StudentTravelNotice.create({
        student: request.user.id,
        studentName: request.user.name,
        registerNumber: request.user.registerNumber || "",
        bus: bus._id,
        busNumber: bus.busNumber,
        pickupStop: request.user.primaryStop || "",
        serviceDate: targetDate,
        reason,
        message: typeof message === "string" ? message.trim() : "",
        cutoffAt,
      });

      // Keep unconfirmed trip attendance synced without overriding verified records
      await Attendance.updateMany(
        {
          student: request.user.id,
          busNumber: bus.busNumber,
          serviceDate: targetDate,
          status: "NOT CONFIRMED",
        },
        { $set: { status: "NOT TRAVELLING", physicalVerified: false } },
      );

      const summary = await buildBusAttendanceSummary(
        bus.busNumber,
        "MORNING",
        targetDate,
      );

      const noticeAlert = await Notification.create({
        title: `Not Travelling Notice · ${request.user.name} (${bus.busNumber})`,
        detail: `${request.user.name} (${request.user.registerNumber || "Student"}) is not travelling on ${targetDate}. Reason: ${reason}.`,
        category: "general",
        targetRole: "Driver",
        busNumber: bus.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      const noticePayload = attachEditableFlag(created);
      if (io) {
        io.to(busStaffRoom(bus.busNumber))
          .to(roleRoom("Admin"))
          .to(userRoom(request.user.id))
          .emit("travelNotice:created", noticePayload);
        io.to(busStaffRoom(bus.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", summary);
        emitAuthorizedNotification(io, noticeAlert);
      }

      return response.status(201).json({
        message: "Not Travelling notice submitted.",
        notice: noticePayload,
        summary,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/my",
  authenticateToken,
  authorizeRoles("Student"),
  async (request, response, next) => {
    try {
      const notices = await StudentTravelNotice.find({
        student: request.user.id,
      }).sort({ serviceDate: -1, createdAt: -1 });
      return response.status(200).json(notices.map(attachEditableFlag));
    } catch (error) {
      return next(error);
    }
  },
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("Student"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "Invalid notice ID." });
      }
      const notice = await StudentTravelNotice.findById(request.params.id);
      if (!notice) {
        return response.status(404).json({ message: "Travel notice not found." });
      }
      if (notice.student.toString() !== request.user.id) {
        return response.status(403).json({
          message: "You cannot modify another student's travel notice.",
        });
      }
      if (notice.status !== "ACTIVE") {
        return response.status(400).json({
          message: "Cancelled travel notices cannot be edited.",
        });
      }
      if (new Date() > new Date(notice.cutoffAt)) {
        return response.status(400).json({
          message: "Cutoff time has passed; this notice can no longer be modified.",
        });
      }

      const { reason, message } = request.body || {};
      if (!reason || !TRAVEL_NOTICE_REASONS.includes(reason)) {
        return response.status(400).json({
          message: "Select a valid reason for not travelling.",
        });
      }

      notice.reason = reason;
      notice.message = typeof message === "string" ? message.trim() : "";
      await notice.save();

      const summary = await buildBusAttendanceSummary(
        notice.busNumber,
        "MORNING",
        notice.serviceDate,
      );
      const noticePayload = attachEditableFlag(notice);
      const io = request.app.get("io");
      if (io) {
        io.to(busStaffRoom(notice.busNumber))
          .to(roleRoom("Admin"))
          .to(userRoom(notice.student))
          .emit("travelNotice:updated", noticePayload);
        io.to(busStaffRoom(notice.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", summary);
      }

      return response.status(200).json({
        message: "Travel notice updated.",
        notice: noticePayload,
        summary,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("Student"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "Invalid notice ID." });
      }
      const notice = await StudentTravelNotice.findById(request.params.id);
      if (!notice) {
        return response.status(404).json({ message: "Travel notice not found." });
      }
      if (notice.student.toString() !== request.user.id) {
        return response.status(403).json({
          message: "You cannot cancel another student's travel notice.",
        });
      }
      if (notice.status === "CANCELLED") {
        return response.status(400).json({ message: "Notice is already cancelled." });
      }
      if (new Date() > new Date(notice.cutoffAt)) {
        return response.status(400).json({
          message: "Cutoff time has passed; this notice cannot be cancelled.",
        });
      }

      notice.status = "CANCELLED";
      await notice.save();

      await Attendance.updateMany(
        {
          student: notice.student,
          busNumber: notice.busNumber,
          serviceDate: notice.serviceDate,
          status: "NOT TRAVELLING",
        },
        { $set: { status: "NOT CONFIRMED", physicalVerified: false } },
      );

      const summary = await buildBusAttendanceSummary(
        notice.busNumber,
        "MORNING",
        notice.serviceDate,
      );
      const cancelAlert = await Notification.create({
        title: `Travel Notice Cancelled · ${notice.studentName} (${notice.busNumber})`,
        detail: `${notice.studentName} cancelled their Not Travelling notice for ${notice.serviceDate}.`,
        category: "general",
        targetRole: "Driver",
        busNumber: notice.busNumber,
        createdByName: request.user.name,
      });

      const noticePayload = attachEditableFlag(notice);
      const io = request.app.get("io");
      if (io) {
        io.to(busStaffRoom(notice.busNumber))
          .to(roleRoom("Admin"))
          .to(userRoom(notice.student))
          .emit("travelNotice:cancelled", noticePayload);
        io.to(busStaffRoom(notice.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", summary);
        emitAuthorizedNotification(io, cancelAlert);
      }

      return response.status(200).json({
        message: "Travel notice cancelled.",
        notice: noticePayload,
        summary,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/bus",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    try {
      const dateStr =
        typeof request.query.date === "string" && isValidDateString(request.query.date)
          ? request.query.date.trim()
          : getTodayDateString();

      const requestedBus =
        typeof request.query.busNumber === "string" && request.query.busNumber.trim()
          ? request.query.busNumber.trim().toUpperCase()
          : request.user.assignedBusNumber;

      const allowed = await resolveAuthorizedBusNumbers(request.user, dateStr);
      if (allowed && !allowed.has(requestedBus)) {
        return response.status(403).json({
          message: `You are not authorized to view travel notices for bus ${requestedBus}.`,
        });
      }

      const [notices, totalAssignedStudents] = await Promise.all([
        StudentTravelNotice.find({
          busNumber: requestedBus,
          serviceDate: dateStr,
          status: "ACTIVE",
        }).sort({ createdAt: -1 }),
        User.countDocuments({
          role: "Student",
          assignedBusNumber: requestedBus,
        }),
      ]);

      const notTravellingCount = notices.length;
      const expectedPassengerCount = Math.max(
        0,
        totalAssignedStudents - notTravellingCount,
      );

      return response.status(200).json({
        busNumber: requestedBus,
        serviceDate: dateStr,
        totalAssignedStudents,
        notTravellingCount,
        expectedPassengerCount,
        notices: notices.map(attachEditableFlag),
      });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
