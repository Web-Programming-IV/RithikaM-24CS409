import express from "express";
import mongoose from "mongoose";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import Attendance, { ATTENDANCE_STATUSES } from "../models/Attendance.js";
import Bus from "../models/Bus.js";
import FacultyTemporaryAssignment from "../models/FacultyTemporaryAssignment.js";
import Notification from "../models/Notification.js";
import StudentTravelNotice from "../models/StudentTravelNotice.js";
import Trip, { TRIP_TYPES } from "../models/Trip.js";
import User from "../models/User.js";
import {
  buildBusAttendanceSummary,
  busRoom,
  busStaffRoom,
  emitAuthorizedNotification,
  roleRoom,
  userRoom,
} from "../socket/socketServer.js";
import { getTodayDateString, isValidDateString } from "../utils/validators.js";

const router = express.Router();

async function userCanAccessBus(user, busNumber, dateStr) {
  const targetBus = busNumber.toUpperCase();
  if (user.role === "Admin") {
    return true;
  }
  if (user.assignedBusNumber?.toUpperCase() === targetBus) {
    return true;
  }
  if (user.role === "Faculty") {
    const temp = await FacultyTemporaryAssignment.findOne({
      replacementFaculty: user.id,
      busNumber: targetBus,
      status: "ACTIVE",
      startDate: { $lte: dateStr },
      endDate: { $gte: dateStr },
    }).lean();
    return Boolean(temp);
  }
  return false;
}

async function recalculateTripCounts(trip) {
  const tripDoc =
    typeof trip === "string" || trip instanceof mongoose.Types.ObjectId
      ? await Trip.findById(trip).lean()
      : trip;
  if (!tripDoc) {
    return null;
  }
  return buildBusAttendanceSummary(
    tripDoc.busNumber,
    tripDoc.tripType,
    tripDoc.serviceDate,
  );
}

async function ensureAttendanceRosterForTrip(trip, bus) {
  const [students, notices] = await Promise.all([
    User.find({ role: "Student", assignedBusNumber: bus.busNumber })
      .sort({ registerNumber: 1, name: 1 })
      .lean(),
    StudentTravelNotice.find({
      busNumber: bus.busNumber,
      serviceDate: trip.serviceDate,
      status: "ACTIVE",
    }).lean(),
  ]);

  const noticeByStudent = new Map(
    notices.map((n) => [n.student.toString(), n]),
  );

  for (const student of students) {
    const existing = await Attendance.findOne({
      trip: trip._id,
      student: student._id,
    });
    if (!existing) {
      const hasNotice = noticeByStudent.has(student._id.toString());
      await Attendance.create({
        trip: trip._id,
        bus: bus._id,
        busNumber: bus.busNumber,
        student: student._id,
        studentName: student.name,
        registerNumber: student.registerNumber || "",
        serviceDate: trip.serviceDate,
        tripType: trip.tripType,
        pickupStop: student.primaryStop || bus.nextStop,
        status: hasNotice ? "NOT TRAVELLING" : "NOT CONFIRMED",
        physicalVerified: false,
      });
    }
  }

  return noticeByStudent;
}

router.get(
  "/students",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    try {
      const dateStr =
        typeof request.query.date === "string" && isValidDateString(request.query.date)
          ? request.query.date.trim()
          : getTodayDateString();
      const busNumber = (
        request.query.busNumber || request.user.assignedBusNumber || ""
      )
        .toString()
        .trim()
        .toUpperCase();

      if (!(await userCanAccessBus(request.user, busNumber, dateStr))) {
        return response.status(403).json({
          message: `You are not authorized to view students for bus ${busNumber}.`,
        });
      }

      const filter = { role: "Student", assignedBusNumber: busNumber };
      const search = (request.query.search || "").toString().trim();
      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: regex }, { registerNumber: regex }];
      }

      const students = await User.find(filter)
        .select("name email registerNumber assignedBusNumber primaryStop department")
        .sort({ registerNumber: 1, name: 1 })
        .lean();

      return response.status(200).json(students);
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/trips/start",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    try {
      const { busNumber: rawBus, tripType, serviceDate } = request.body || {};
      const dateStr = (serviceDate || getTodayDateString()).trim();
      if (!isValidDateString(dateStr)) {
        return response.status(400).json({ message: "Valid serviceDate (YYYY-MM-DD) is required." });
      }
      if (!TRIP_TYPES.includes(tripType)) {
        return response.status(400).json({
          message: "tripType must be MORNING or EVENING.",
        });
      }

      if (request.user.role === "Driver" && tripType !== "MORNING") {
        return response.status(403).json({
          message: "Only Faculty or Admin can start an EVENING attendance trip.",
        });
      }
      if (request.user.role === "Faculty" && tripType !== "EVENING") {
        return response.status(403).json({
          message: "Drivers start MORNING trips. Faculty start EVENING trips.",
        });
      }

      const targetBusNumber = (rawBus || request.user.assignedBusNumber || "")
        .trim()
        .toUpperCase();
      if (!(await userCanAccessBus(request.user, targetBusNumber, dateStr))) {
        return response.status(403).json({
          message: `You are not authorized to start a trip for bus ${targetBusNumber}.`,
        });
      }

      const bus = await Bus.findOne({ busNumber: targetBusNumber });
      if (!bus) {
        return response.status(404).json({ message: `Bus ${targetBusNumber} not found.` });
      }

      let trip = await Trip.findOne({
        bus: bus._id,
        tripType,
        serviceDate: dateStr,
      });

      let createdNow = false;
      if (!trip) {
        trip = await Trip.create({
          bus: bus._id,
          busNumber: bus.busNumber,
          tripType,
          serviceDate: dateStr,
          startedBy: request.user.id,
          driver: request.user.role === "Driver" ? request.user.id : bus.assignedDriver,
          faculty: request.user.role === "Faculty" ? request.user.id : bus.permanentFaculty,
          status: "IN_PROGRESS",
        });
        createdNow = true;

        bus.tripActive = true;
        await bus.save();

        const notice = await Notification.create({
          title: `Bus ${bus.busNumber} ${tripType.toLowerCase()} trip started`,
          detail: `${request.user.name} started the ${tripType.toLowerCase()} trip for ${bus.route} (${dateStr}).`,
          category: "trip_start",
          targetRole: "All",
          busNumber: bus.busNumber,
          createdByName: request.user.name,
        });
        emitAuthorizedNotification(request.app.get("io"), notice);
      }

      await ensureAttendanceRosterForTrip(trip, bus);
      const counts = await recalculateTripCounts(trip);
      const freshTrip = await Trip.findById(trip._id).lean();
      const records = await Attendance.find({ trip: trip._id })
        .sort({ registerNumber: 1, studentName: 1 })
        .lean();

      const io = request.app.get("io");
      if (io) {
        io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("busUpdated", bus);
        const tripPayload = {
          tripId: freshTrip._id.toString(),
          busNumber: bus.busNumber,
          tripType,
          serviceDate: dateStr,
          status: freshTrip.status,
          startedBy: request.user.name,
        };
        if (createdNow) {
          io.to(busRoom(bus.busNumber)).to(roleRoom("Admin")).emit("trip:started", tripPayload);
        }
        io.to(busRoom(bus.busNumber))
          .to(roleRoom("Admin"))
          .emit("trip:statusUpdated", tripPayload);
        io.to(busStaffRoom(bus.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", counts);
      }

      return response.status(200).json({
        message: `${tripType} trip ready for Bus ${bus.busNumber}.`,
        trip: freshTrip,
        bus,
        counts,
        records,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/trip",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    try {
      const dateStr =
        typeof request.query.date === "string" && isValidDateString(request.query.date)
          ? request.query.date.trim()
          : getTodayDateString();
      const tripType = (request.query.tripType || "MORNING").toString().toUpperCase();
      if (!TRIP_TYPES.includes(tripType)) {
        return response.status(400).json({ message: "tripType must be MORNING or EVENING." });
      }
      const busNumber = (
        request.query.busNumber || request.user.assignedBusNumber || ""
      )
        .toString()
        .trim()
        .toUpperCase();

      if (!(await userCanAccessBus(request.user, busNumber, dateStr))) {
        return response.status(403).json({
          message: `You are not authorized to view attendance for bus ${busNumber}.`,
        });
      }

      const bus = await Bus.findOne({ busNumber }).lean();
      if (!bus) {
        return response.status(404).json({ message: `Bus ${busNumber} not found.` });
      }

      const trip = await Trip.findOne({
        bus: bus._id,
        tripType,
        serviceDate: dateStr,
      })
        .populate("departureConfirmedBy", "name role")
        .populate("attendanceSubmittedBy", "name role")
        .lean();

      const notices = await StudentTravelNotice.find({
        busNumber,
        serviceDate: dateStr,
        status: "ACTIVE",
      }).lean();

      if (!trip) {
        const counts = await buildBusAttendanceSummary(busNumber, tripType, dateStr);
        return response.status(200).json({
          trip: null,
          bus,
          counts,
          notices,
          records: [],
        });
      }

      const noticeByStudent = await ensureAttendanceRosterForTrip(trip, bus);
      const counts = await recalculateTripCounts(trip);
      const freshTrip = await Trip.findById(trip._id)
        .populate("departureConfirmedBy", "name role")
        .populate("attendanceSubmittedBy", "name role")
        .lean();

      const filter = { trip: trip._id };
      const search = (request.query.search || "").toString().trim();
      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ studentName: regex }, { registerNumber: regex }];
      }

      const records = await Attendance.find(filter)
        .sort({ registerNumber: 1, studentName: 1 })
        .lean();

      const enrichedRecords = records.map((rec) => {
        const notice = noticeByStudent.get(rec.student.toString());
        return {
          ...rec,
          travelNotice: notice
            ? { reason: notice.reason, message: notice.message, serviceDate: notice.serviceDate }
            : null,
        };
      });

      return response.status(200).json({
        trip: freshTrip,
        bus,
        counts,
        notices,
        records: enrichedRecords,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/mark",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    try {
      const { attendanceId, status, physicalVerified, reason } = request.body || {};
      if (!mongoose.isValidObjectId(attendanceId)) {
        return response.status(400).json({ message: "Valid attendanceId is required." });
      }
      if (!ATTENDANCE_STATUSES.includes(status)) {
        return response.status(400).json({ message: "Invalid attendance status." });
      }

      const record = await Attendance.findById(attendanceId);
      if (!record) {
        return response.status(404).json({ message: "Attendance record not found." });
      }

      if (!(await userCanAccessBus(request.user, record.busNumber, record.serviceDate))) {
        return response.status(403).json({
          message: `You cannot mark attendance for bus ${record.busNumber}.`,
        });
      }

      const [trip, bus] = await Promise.all([
        Trip.findById(record.trip),
        Bus.findById(record.bus),
      ]);
      if (!trip || !bus) {
        return response.status(404).json({ message: "Associated trip or bus not found." });
      }

      if (
        (trip.status === "ATTENDANCE_SUBMITTED" || trip.status === "DEPARTURE_CONFIRMED") &&
        request.user.role !== "Admin"
      ) {
        return response.status(400).json({
          message: "Attendance is already finalized for this trip. Contact Admin for an audited override.",
        });
      }

      if (status === "PRESENT" && physicalVerified !== true) {
        return response.status(400).json({
          message: "Physical boarding verification is required before marking a student PRESENT.",
        });
      }

      if (request.user.role === "Admin" && record.status !== status) {
        if (!reason || typeof reason !== "string" || reason.trim().length < 3) {
          return response.status(400).json({
            message: "Admin attendance override requires a mandatory reason (min 3 characters).",
          });
        }
      }

      if (status === "PRESENT" && record.status !== "PRESENT") {
        const currentPresent = await Attendance.countDocuments({
          trip: trip._id,
          status: "PRESENT",
        });
        if (currentPresent >= bus.capacity) {
          return response.status(400).json({
            message: `Bus ${bus.busNumber} seating capacity (${bus.capacity}) reached. Cannot exceed capacity.`,
          });
        }
      }

      const previousStatus = record.status;
      if (previousStatus !== status && previousStatus !== "NOT CONFIRMED") {
        record.correctionHistory.push({
          previousStatus,
          newStatus: status,
          reason:
            (typeof reason === "string" && reason.trim()) ||
            `Updated during ${trip.tripType.toLowerCase()} verification`,
          changedBy: request.user.id,
          changedByName: request.user.name,
          changedByRole: request.user.role,
          changedAt: new Date(),
        });
      } else if (request.user.role === "Admin" && previousStatus !== status) {
        record.correctionHistory.push({
          previousStatus,
          newStatus: status,
          reason: reason.trim(),
          changedBy: request.user.id,
          changedByName: request.user.name,
          changedByRole: request.user.role,
          changedAt: new Date(),
        });
      }

      record.status = status;
      record.physicalVerified = status === "PRESENT";
      record.markedBy = request.user.id;
      record.markedByName = request.user.name;
      record.markedByRole = request.user.role;
      record.markedAt = new Date();
      await record.save();

      const counts = await recalculateTripCounts(trip);
      const io = request.app.get("io");
      if (io) {
        const attendancePayload = {
          record,
          busNumber: record.busNumber,
          tripType: record.tripType,
          serviceDate: record.serviceDate,
          markedBy: request.user.name,
          markedByRole: request.user.role,
          counts,
        };
        io.to(busStaffRoom(record.busNumber))
          .to(roleRoom("Admin"))
          .to(userRoom(record.student))
          .emit("attendance:marked", attendancePayload);
        io.to(busStaffRoom(record.busNumber))
          .to(roleRoom("Admin"))
          .to(userRoom(record.student))
          .emit("attendance:updated", attendancePayload);
        io.to(busStaffRoom(record.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", counts);
      }

      return response.status(200).json({
        message: `${record.studentName} marked ${status}.`,
        record,
        counts,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    request.body = { ...(request.body || {}), attendanceId: request.params.id };
    return router.handle(
      { ...request, method: "POST", url: "/mark" },
      response,
      next,
    );
  },
);

router.post(
  "/trips/:tripId/submit",
  authenticateToken,
  authorizeRoles("Driver", "Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.tripId)) {
        return response.status(400).json({ message: "Invalid trip ID." });
      }
      const trip = await Trip.findById(request.params.tripId);
      if (!trip) {
        return response.status(404).json({ message: "Trip not found." });
      }
      if (trip.tripType !== "MORNING" && request.user.role !== "Admin") {
        return response.status(403).json({
          message: "Morning attendance submission is for MORNING trips.",
        });
      }
      if (!(await userCanAccessBus(request.user, trip.busNumber, trip.serviceDate))) {
        return response.status(403).json({ message: "Not authorized for this bus." });
      }

      const unconfirmed = await Attendance.countDocuments({
        trip: trip._id,
        status: "NOT CONFIRMED",
      });
      if (unconfirmed > 0) {
        return response.status(400).json({
          message: `${unconfirmed} student(s) are still NOT CONFIRMED. Mark verified non-boarders as ABSENT / NO SHOW before submitting.`,
        });
      }

      const counts = await recalculateTripCounts(trip);
      trip.status = "ATTENDANCE_SUBMITTED";
      trip.attendanceSubmittedAt = new Date();
      trip.attendanceSubmittedBy = request.user.id;
      trip.passengerCount = counts.presentCount;
      await trip.save();

      const notice = await Notification.create({
        title: `Morning attendance submitted · Bus ${trip.busNumber}`,
        detail: `${request.user.name} submitted morning attendance (${counts.presentCount} PRESENT, ${counts.absentCount} ABSENT / NO SHOW, ${counts.notTravellingCount} NOT TRAVELLING).`,
        category: "trip_end",
        targetRole: "All",
        busNumber: trip.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      if (io) {
        const tripPayload = {
          tripId: trip._id.toString(),
          busNumber: trip.busNumber,
          tripType: trip.tripType,
          serviceDate: trip.serviceDate,
          status: trip.status,
          submittedBy: request.user.name,
          counts,
        };
        io.to(busStaffRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:submitted", tripPayload);
        io.to(busRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("trip:statusUpdated", tripPayload);
        io.to(busStaffRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", counts);
        emitAuthorizedNotification(io, notice);
      }

      return response.status(200).json({
        message: "Morning attendance submitted successfully.",
        trip,
        counts,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/trips/:tripId/confirm-departure",
  authenticateToken,
  authorizeRoles("Faculty", "Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.tripId)) {
        return response.status(400).json({ message: "Invalid trip ID." });
      }
      const trip = await Trip.findById(request.params.tripId);
      if (!trip) {
        return response.status(404).json({ message: "Trip not found." });
      }
      if (trip.tripType !== "EVENING" && request.user.role !== "Admin") {
        return response.status(403).json({
          message: "Departure confirmation is for EVENING trips.",
        });
      }
      if (!(await userCanAccessBus(request.user, trip.busNumber, trip.serviceDate))) {
        return response.status(403).json({ message: "Not authorized for this bus." });
      }

      const unconfirmed = await Attendance.countDocuments({
        trip: trip._id,
        status: "NOT CONFIRMED",
      });
      if (unconfirmed > 0) {
        return response.status(400).json({
          message: `${unconfirmed} student(s) are still NOT CONFIRMED. Complete attendance review before confirming departure.`,
        });
      }

      const counts = await recalculateTripCounts(trip);
      const departureNote =
        typeof request.body?.departureNote === "string"
          ? request.body.departureNote.trim()
          : "All boarding students verified; cleared for departure.";

      trip.status = "DEPARTURE_CONFIRMED";
      trip.attendanceSubmittedAt = trip.attendanceSubmittedAt || new Date();
      trip.attendanceSubmittedBy = trip.attendanceSubmittedBy || request.user.id;
      trip.departureConfirmedAt = new Date();
      trip.departureConfirmedBy = request.user.id;
      trip.departureNote = departureNote;
      trip.passengerCount = counts.presentCount;
      await trip.save();

      const notice = await Notification.create({
        title: `Evening departure authorized · Bus ${trip.busNumber}`,
        detail: `${request.user.name} confirmed ${counts.presentCount} boarded passengers and authorized evening departure. Note: ${departureNote}`,
        category: "trip_start",
        targetRole: "All",
        busNumber: trip.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      if (io) {
        const depPayload = {
          tripId: trip._id.toString(),
          busNumber: trip.busNumber,
          tripType: trip.tripType,
          serviceDate: trip.serviceDate,
          status: trip.status,
          departureNote,
          confirmedBy: request.user.name,
          counts,
        };
        io.to(busStaffRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:departureAuthorized", depPayload);
        io.to(busRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("trip:statusUpdated", depPayload);
        io.to(busStaffRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", counts);
        emitAuthorizedNotification(io, notice);
      }

      return response.status(200).json({
        message: "Evening attendance confirmed and departure authorized for driver.",
        trip,
        counts,
      });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/trips/:tripId/end",
  authenticateToken,
  authorizeRoles("Driver", "Faculty", "Admin"),
  async (request, response, next) => {
    try {
      if (!mongoose.isValidObjectId(request.params.tripId)) {
        return response.status(400).json({ message: "Invalid trip ID." });
      }
      const trip = await Trip.findById(request.params.tripId);
      if (!trip) {
        return response.status(404).json({ message: "Trip not found." });
      }
      if (!(await userCanAccessBus(request.user, trip.busNumber, trip.serviceDate))) {
        return response.status(403).json({ message: "Not authorized for this bus." });
      }

      trip.status = "COMPLETED";
      await trip.save();
      const bus = await Bus.findByIdAndUpdate(
        trip.bus,
        { tripActive: false, status: "Completed" },
        { returnDocument: "after" },
      );

      const counts = await recalculateTripCounts(trip);
      const notice = await Notification.create({
        title: `Bus ${trip.busNumber} ${trip.tripType.toLowerCase()} trip completed`,
        detail: `${request.user.name} ended the ${trip.tripType.toLowerCase()} trip (${counts.presentCount} boarded).`,
        category: "trip_end",
        targetRole: "All",
        busNumber: trip.busNumber,
        createdByName: request.user.name,
      });

      const io = request.app.get("io");
      if (io) {
        const endPayload = {
          tripId: trip._id.toString(),
          busNumber: trip.busNumber,
          tripType: trip.tripType,
          serviceDate: trip.serviceDate,
          status: trip.status,
          endedBy: request.user.name,
          counts,
        };
        if (bus) {
          io.to(busRoom(trip.busNumber)).to(roleRoom("Admin")).emit("busUpdated", bus);
        }
        io.to(busRoom(trip.busNumber)).to(roleRoom("Admin")).emit("trip:ended", endPayload);
        io.to(busRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("trip:statusUpdated", endPayload);
        io.to(busStaffRoom(trip.busNumber))
          .to(roleRoom("Admin"))
          .emit("attendance:summaryUpdated", counts);
        emitAuthorizedNotification(io, notice);
      }

      return response.status(200).json({
        message: `${trip.tripType} trip completed for Bus ${trip.busNumber}.`,
        trip,
        bus,
        counts,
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
      const records = await Attendance.find({ student: request.user.id })
        .sort({ serviceDate: -1, createdAt: -1 })
        .limit(20)
        .lean();
      return response.status(200).json(records);
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  "/summary",
  authenticateToken,
  async (request, response, next) => {
    try {
      const dateStr =
        typeof request.query.date === "string" && isValidDateString(request.query.date)
          ? request.query.date.trim()
          : getTodayDateString();
      const busFilter =
        request.user.role === "Admin" && request.query.busNumber
          ? { busNumber: request.query.busNumber.toString().trim().toUpperCase() }
          : request.user.role === "Admin"
            ? {}
            : { busNumber: request.user.assignedBusNumber };

      const [trips, buses, notices] = await Promise.all([
        Trip.find({ serviceDate: dateStr, ...busFilter })
          .populate("departureConfirmedBy", "name role")
          .sort({ busNumber: 1, tripType: 1 })
          .lean(),
        Bus.find(busFilter).sort({ busNumber: 1 }).lean(),
        StudentTravelNotice.find({
          serviceDate: dateStr,
          status: "ACTIVE",
          ...busFilter,
        }).lean(),
      ]);

      return response.status(200).json({
        serviceDate: dateStr,
        trips,
        buses,
        activeNoticesCount: notices.length,
      });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
