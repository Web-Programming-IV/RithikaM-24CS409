import express from "express";
import mongoose from "mongoose";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Bus from "../models/Bus.js";
import FacultyLeaveRequest from "../models/FacultyLeaveRequest.js";
import FacultyTemporaryAssignment from "../models/FacultyTemporaryAssignment.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import {
  busRoom,
  busStaffRoom,
  emitAuthorizedNotification,
  grantUserBusRoom,
  roleRoom,
  userRoom,
} from "../socket/socketServer.js";
import { getTodayDateString, isValidDateString } from "../utils/validators.js";

const router = express.Router();

router.post(
  "/",
  authenticateToken,
  authorizeRoles("Faculty"),
  async (request, response, next) => {
    try {
      const { startDate, endDate, reason, description } = request.body || {};
      const errors = {};
      const start = (startDate || "").trim();
      const end = (endDate || startDate || "").trim();

      if (!isValidDateString(start)) {
        errors.startDate = "Select a valid start date (YYYY-MM-DD).";
      } else if (start < getTodayDateString()) {
        errors.startDate = "Start date cannot be in the past.";
      }

      if (!isValidDateString(end)) {
        errors.endDate = "Select a valid end date (YYYY-MM-DD).";
      } else if (isValidDateString(start) && end < start) {
        errors.endDate = "End date cannot be earlier than start date.";
      }

      if (!reason || typeof reason !== "string" || reason.trim().length < 3) {
        errors.reason = "Leave reason must be at least 3 characters.";
      }

      if (Object.keys(errors).length > 0) {
        return response.status(400).json({
          message: Object.values(errors)[0],
          errors,
        });
      }

      const bus =
        (await Bus.findOne({ permanentFaculty: request.user.id })) ||
        (await Bus.findOne({ busNumber: request.user.assignedBusNumber }));

      if (!bus) {
        return response.status(404).json({
          message: "No assigned bus found for this faculty account.",
        });
      }

      const overlapping = await FacultyLeaveRequest.findOne({
        faculty: request.user.id,
        status: { $in: ["PENDING", "APPROVED"] },
        startDate: { $lte: end },
        endDate: { $gte: start },
      });
      if (overlapping) {
        return response.status(409).json({
          message: `You already have a ${overlapping.status} leave request overlapping ${start} to ${end}.`,
        });
      }

      const leave = await FacultyLeaveRequest.create({
        faculty: request.user.id,
        facultyName: request.user.name,
        facultyEmail: request.user.email,
        bus: bus._id,
        busNumber: bus.busNumber,
        startDate: start,
        endDate: end,
        reason: reason.trim(),
        description: typeof description === "string" ? description.trim() : "",
        status: "PENDING",
      });

      const notice = await Notification.create({
        title: `Faculty Leave Request · ${request.user.name} (${bus.busNumber})`,
        detail: `${request.user.name} requested leave from ${start} to ${end}. Reason: ${reason.trim()}.`,
        category: "general",
        targetRole: "Admin",
        busNumber: bus.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      if (io) {
        io.to(roleRoom("Admin"))
          .to(userRoom(request.user.id))
          .emit("facultyLeave:submitted", leave);
        emitAuthorizedNotification(io, notice);
      }

      return response.status(201).json({
        message: "Leave request submitted with PENDING status.",
        leave,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/my",
  authenticateToken,
  authorizeRoles("Faculty"),
  async (request, response, next) => {
    try {
      const [leaves, replacementDuties, myBusReplacements] = await Promise.all([
        FacultyLeaveRequest.find({ faculty: request.user.id })
          .sort({ createdAt: -1 })
          .lean(),
        FacultyTemporaryAssignment.find({ replacementFaculty: request.user.id })
          .sort({ startDate: -1 })
          .lean(),
        FacultyTemporaryAssignment.find({ originalFaculty: request.user.id })
          .sort({ startDate: -1 })
          .lean(),
      ]);

      return response.status(200).json({
        leaves,
        replacementDuties,
        myBusReplacements,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/pending",
  authenticateToken,
  authorizeRoles("Admin"),
  async (_request, response, next) => {
    try {
      const pending = await FacultyLeaveRequest.find({ status: "PENDING" })
        .sort({ createdAt: -1 })
        .lean();
      return response.status(200).json(pending);
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/all",
  authenticateToken,
  authorizeRoles("Admin"),
  async (_request, response, next) => {
    try {
      const all = await FacultyLeaveRequest.find().sort({ createdAt: -1 }).lean();
      return response.status(200).json(all);
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/available-replacements",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      const startDate = (request.query.startDate || getTodayDateString()).toString();
      const endDate = (request.query.endDate || startDate).toString();
      const excludeFacultyId = (request.query.excludeFacultyId || "").toString();

      const [allFaculty, busyLeaves, busyAssignments] = await Promise.all([
        User.find({ role: "Faculty" })
          .select("name email employeeId assignedBusNumber department isAvailableReplacement")
          .sort({ name: 1 })
          .lean(),
        FacultyLeaveRequest.find({
          status: "APPROVED",
          startDate: { $lte: endDate },
          endDate: { $gte: startDate },
        }).lean(),
        FacultyTemporaryAssignment.find({
          status: "ACTIVE",
          startDate: { $lte: endDate },
          endDate: { $gte: startDate },
        }).lean(),
      ]);

      const unavailableIds = new Set([
        ...(excludeFacultyId ? [excludeFacultyId] : []),
        ...busyLeaves.map((l) => l.faculty.toString()),
        ...busyAssignments.map((a) => a.replacementFaculty.toString()),
      ]);

      const available = allFaculty.filter((f) => !unavailableIds.has(f._id.toString()));
      return response.status(200).json(available);
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/:id/decision",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.id)) {
        return response.status(400).json({ message: "Invalid leave request ID." });
      }
      const { decision, replacementFacultyId, reviewNote } = request.body || {};
      if (!["APPROVED", "REJECTED"].includes(decision)) {
        return response.status(400).json({
          message: "Decision must be APPROVED or REJECTED.",
        });
      }

      const leave = await FacultyLeaveRequest.findById(request.params.id);
      if (!leave) {
        return response.status(404).json({ message: "Faculty leave request not found." });
      }
      if (leave.status !== "PENDING") {
        return response.status(400).json({
          message: `This leave request has already been ${leave.status}.`,
        });
      }

      let assignment = null;
      if (decision === "APPROVED") {
        if (!mongoose.isValidObjectId(replacementFacultyId)) {
          return response.status(400).json({
            message: "Select an available replacement faculty member before approving.",
          });
        }
        if (replacementFacultyId === leave.faculty.toString()) {
          return response.status(400).json({
            message: "The requesting faculty member cannot replace themselves.",
          });
        }

        const replacement = await User.findOne({
          _id: replacementFacultyId,
          role: "Faculty",
        });
        if (!replacement) {
          return response.status(404).json({
            message: "Selected replacement faculty member was not found.",
          });
        }

        const conflict = await FacultyTemporaryAssignment.findOne({
          replacementFaculty: replacement._id,
          status: "ACTIVE",
          startDate: { $lte: leave.endDate },
          endDate: { $gte: leave.startDate },
        });
        if (conflict) {
          return response.status(409).json({
            message: `${replacement.name} already has a temporary assignment during ${leave.startDate} to ${leave.endDate}.`,
          });
        }

        // Note: Bus.permanentFaculty and User.assignedBusNumber remain untouched.
        assignment = await FacultyTemporaryAssignment.create({
          leaveRequest: leave._id,
          bus: leave.bus,
          busNumber: leave.busNumber,
          originalFaculty: leave.faculty,
          originalFacultyName: leave.facultyName,
          replacementFaculty: replacement._id,
          replacementFacultyName: replacement.name,
          replacementFacultyEmail: replacement.email,
          startDate: leave.startDate,
          endDate: leave.endDate,
          assignedBy: request.user.id,
          assignedByName: request.user.name,
          status: "ACTIVE",
        });
      }

      leave.status = decision;
      leave.reviewedBy = request.user.id;
      leave.reviewedByName = request.user.name;
      leave.reviewedAt = new Date();
      leave.reviewNote = typeof reviewNote === "string" ? reviewNote.trim() : "";
      await leave.save();

      const notice = await Notification.create({
        title:
          decision === "APPROVED"
            ? `Faculty Replacement Assigned · Bus ${leave.busNumber}`
            : `Faculty Leave Rejected · ${leave.facultyName}`,
        detail:
          decision === "APPROVED"
            ? `${assignment.replacementFacultyName} will temporarily cover Bus ${leave.busNumber} (${leave.startDate} to ${leave.endDate}) while ${leave.facultyName} is on leave. Permanent assignment unchanged.`
            : `${leave.facultyName}'s leave request (${leave.startDate} to ${leave.endDate}) was rejected.`,
        category: "general",
        targetRole: "All",
        busNumber: leave.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      if (io) {
        const leaveEvent =
          decision === "APPROVED" ? "facultyLeave:approved" : "facultyLeave:rejected";
        io.to(userRoom(leave.faculty))
          .to(roleRoom("Admin"))
          .to(busStaffRoom(leave.busNumber))
          .emit(leaveEvent, { leave, assignment });

        if (decision === "APPROVED" && assignment) {
          await grantUserBusRoom(io, assignment.replacementFaculty, leave.busNumber);
          io.to(userRoom(assignment.replacementFaculty))
            .to(userRoom(assignment.originalFaculty))
            .to(busRoom(leave.busNumber))
            .to(roleRoom("Admin"))
            .emit("facultyAssignment:created", assignment);
          io.to(userRoom(assignment.replacementFaculty))
            .to(userRoom(assignment.originalFaculty))
            .to(busRoom(leave.busNumber))
            .to(roleRoom("Admin"))
            .emit("facultyAssignment:updated", assignment);
        }

        io.to(userRoom(leave.faculty))
          .to(
            assignment
              ? userRoom(assignment.replacementFaculty)
              : userRoom(leave.faculty),
          )
          .to(busRoom(leave.busNumber))
          .to(roleRoom("Admin"))
          .emit("notification:new", notice);
      }

      return response.status(200).json({
        message:
          decision === "APPROVED"
            ? `Leave approved and temporary replacement ${assignment.replacementFacultyName} assigned.`
            : "Leave request rejected.",
        leave,
        assignment,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/assignments",
  authenticateToken,
  async (request, response, next) => {
    try {
      const dateStr =
        typeof request.query.date === "string" && isValidDateString(request.query.date)
          ? request.query.date.trim()
          : "";

      const filter = {};
      if (request.user.role !== "Admin") {
        filter.status = "ACTIVE";
        if (request.user.role === "Faculty") {
          filter.$or = [
            { busNumber: request.user.assignedBusNumber },
            { replacementFaculty: request.user.id },
            { originalFaculty: request.user.id },
          ];
        } else {
          filter.busNumber = request.user.assignedBusNumber;
        }
      }
      if (dateStr) {
        filter.startDate = { $lte: dateStr };
        filter.endDate = { $gte: dateStr };
      }

      const assignments = await FacultyTemporaryAssignment.find(filter)
        .sort({ createdAt: -1 })
        .lean();

      return response.status(200).json(assignments);
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
