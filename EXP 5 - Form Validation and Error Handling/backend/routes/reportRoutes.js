import express from "express";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Bus from "../models/Bus.js";
import CommuteRequest from "../models/CommuteRequest.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const router = express.Router();

router.get(
  "/summary",
  authenticateToken,
  authorizeRoles("Admin"),
  async (_request, response, next) => {
    try {
      const [buses, users, requests, notifications] = await Promise.all([
        Bus.find().lean(),
        User.find().lean(),
        CommuteRequest.find().lean(),
        Notification.countDocuments(),
      ]);

      const roleCounts = users.reduce(
        (acc, user) => {
          acc[user.role] = (acc[user.role] || 0) + 1;
          return acc;
        },
        { Student: 0, Faculty: 0, Driver: 0, Admin: 0 },
      );

      const passengersByBus = buses.map((bus) => ({
        busNumber: bus.busNumber,
        route: bus.route,
        status: bus.status,
        tripActive: bus.tripActive,
        capacity: bus.capacity,
        allocatedCount: users.filter(
          (u) =>
            (u.role === "Student" || u.role === "Faculty") &&
            u.assignedBusNumber === bus.busNumber,
        ).length,
      }));

      return response.status(200).json({
        totalBuses: buses.length,
        activeTrips: buses.filter((b) => b.tripActive).length,
        delayedBuses: buses.filter((b) => b.status === "Delayed").length,
        roleCounts,
        totalNotifications: notifications,
        openRequests: requests.filter((r) => r.status !== "Resolved").length,
        complaintsCount: requests.filter((r) => r.type === "Transportation Complaint")
          .length,
        absenceCount: requests.filter((r) => r.type === "Absence / Not Travelling")
          .length,
        advisorAlertsCount: requests.filter(
          (r) => r.type === "Class Advisor Lateness Alert",
        ).length,
        passengersByBus,
      });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
