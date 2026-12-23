import express from "express";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Bus from "../models/Bus.js";
import CommuteRequest from "../models/CommuteRequest.js";
import FacultyLeaveRequest from "../models/FacultyLeaveRequest.js";
import FacultyTemporaryAssignment from "../models/FacultyTemporaryAssignment.js";
import Notification from "../models/Notification.js";
import StudentTravelNotice from "../models/StudentTravelNotice.js";
import Trip from "../models/Trip.js";
import User from "../models/User.js";
import { getTodayDateString, isValidDateString } from "../utils/validators.js";

const router = express.Router();

router.get(
  "/summary",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      const dateStr =
        typeof request.query.date === "string" && isValidDateString(request.query.date)
          ? request.query.date.trim()
          : getTodayDateString();

      const [buses, users, requests, notifications, notices, trips, pendingLeaves, activeReplacements] =
        await Promise.all([
          Bus.find().populate("permanentFaculty", "name email").lean(),
          User.find().lean(),
          CommuteRequest.find().lean(),
          Notification.countDocuments(),
          StudentTravelNotice.find({ serviceDate: dateStr, status: "ACTIVE" }).lean(),
          Trip.find({ serviceDate: dateStr }).lean(),
          FacultyLeaveRequest.countDocuments({ status: "PENDING" }),
          FacultyTemporaryAssignment.countDocuments({
            status: "ACTIVE",
            startDate: { $lte: dateStr },
            endDate: { $gte: dateStr },
          }),
        ]);

      const roleCounts = users.reduce(
        (acc, user) => {
          acc[user.role] = (acc[user.role] || 0) + 1;
          return acc;
        },
        { Student: 0, Faculty: 0, Driver: 0, Admin: 0 },
      );

      const passengersByBus = buses.map((bus) => {
        const assignedStudents = users.filter(
          (u) => u.role === "Student" && u.assignedBusNumber === bus.busNumber,
        ).length;
        const notTravellingCount = notices.filter(
          (n) => n.busNumber === bus.busNumber,
        ).length;
        const busTrips = trips.filter((t) => t.busNumber === bus.busNumber);

        return {
          busNumber: bus.busNumber,
          route: bus.route,
          status: bus.status,
          tripActive: bus.tripActive,
          capacity: bus.capacity,
          permanentFacultyName: bus.permanentFaculty?.name || "Unassigned",
          allocatedCount: assignedStudents,
          notTravellingCount,
          expectedCount: Math.max(0, assignedStudents - notTravellingCount),
          morningBoarded:
            busTrips.find((t) => t.tripType === "MORNING")?.passengerCount ?? 0,
          eveningBoarded:
            busTrips.find((t) => t.tripType === "EVENING")?.passengerCount ?? 0,
        };
      });

      return response.status(200).json({
        serviceDate: dateStr,
        totalBuses: buses.length,
        activeTrips: buses.filter((b) => b.tripActive).length,
        delayedBuses: buses.filter((b) => b.status === "Delayed").length,
        roleCounts,
        totalNotifications: notifications,
        openRequests: requests.filter((r) => r.status !== "Resolved").length,
        complaintsCount: requests.filter((r) => r.type === "Transportation Complaint").length,
        absenceCount: requests.filter((r) => r.type === "Absence / Not Travelling").length,
        advisorAlertsCount: requests.filter((r) => r.type === "Class Advisor Lateness Alert").length,
        activeTravelNoticesToday: notices.length,
        pendingFacultyLeaves: pendingLeaves,
        activeFacultyReplacements: activeReplacements,
        passengersByBus,
      });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
