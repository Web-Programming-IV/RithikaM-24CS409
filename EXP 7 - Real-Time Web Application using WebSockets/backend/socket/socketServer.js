import jwt from "jsonwebtoken";
import { Server as SocketIOServer } from "socket.io";
import { getJwtSecret } from "../middleware/authMiddleware.js";
import Attendance from "../models/Attendance.js";
import Bus from "../models/Bus.js";
import FacultyTemporaryAssignment from "../models/FacultyTemporaryAssignment.js";
import StudentTravelNotice from "../models/StudentTravelNotice.js";
import Trip from "../models/Trip.js";
import User from "../models/User.js";
import { getTodayDateString } from "../utils/validators.js";

export const ROOM_PREFIX = {
  USER: "user:",
  ROLE: "role:",
  BUS: "bus:",
  BUS_STAFF: "bus-staff:",
};

export function busRoom(busNumber) {
  return `${ROOM_PREFIX.BUS}${String(busNumber || "").trim().toUpperCase()}`;
}

export function busStaffRoom(busNumber) {
  return `${ROOM_PREFIX.BUS_STAFF}${String(busNumber || "").trim().toUpperCase()}`;
}

export function userRoom(userId) {
  return `${ROOM_PREFIX.USER}${String(userId || "").trim()}`;
}

export function roleRoom(role) {
  return `${ROOM_PREFIX.ROLE}${String(role || "").trim()}`;
}

/**
 * Computes authoritative attendance & seat summary counts directly from MongoDB.
 */
export async function buildBusAttendanceSummary(
  busNumber,
  tripType = "MORNING",
  serviceDate = getTodayDateString(),
) {
  const normalizedBus = String(busNumber || "").trim().toUpperCase();
  const normalizedType = String(tripType || "MORNING").trim().toUpperCase();

  const bus = await Bus.findOne({ busNumber: normalizedBus }).lean();
  const capacity = Number(bus?.capacity) > 0 ? Number(bus.capacity) : 45;

  const [assignedCount, activeNotices, trip] = await Promise.all([
    User.countDocuments({ role: "Student", assignedBusNumber: normalizedBus }),
    StudentTravelNotice.find({
      busNumber: normalizedBus,
      serviceDate,
      status: "ACTIVE",
    }).lean(),
    bus
      ? Trip.findOne({
          bus: bus._id,
          tripType: normalizedType,
          serviceDate,
        }).lean()
      : null,
  ]);

  if (!trip) {
    const notTravellingCount = activeNotices.length;
    const expectedPassengers = Math.max(0, assignedCount - notTravellingCount);
    const notConfirmedCount = Math.max(0, assignedCount - notTravellingCount);
    return {
      busNumber: normalizedBus,
      tripType: normalizedType,
      serviceDate,
      tripId: null,
      tripStatus: "NOT_STARTED",
      capacity,
      totalStudents: assignedCount,
      expectedPassengers,
      actualPassengers: 0,
      presentCount: 0,
      absentCount: 0,
      notTravellingCount,
      notConfirmedCount,
      remainingSeats: capacity,
    };
  }

  const records = await Attendance.find({ trip: trip._id }).lean();
  let presentCount = 0;
  let absentCount = 0;
  let notTravellingCount = 0;
  let notConfirmedCount = 0;

  for (const rec of records) {
    if (rec.status === "PRESENT") presentCount += 1;
    else if (rec.status === "ABSENT / NO SHOW") absentCount += 1;
    else if (rec.status === "NOT TRAVELLING") notTravellingCount += 1;
    else notConfirmedCount += 1;
  }

  const totalStudents = records.length;
  const expectedPassengers = Math.max(0, totalStudents - notTravellingCount);

  await Trip.findByIdAndUpdate(trip._id, {
    passengerCount: presentCount,
    expectedPassengerCount: expectedPassengers,
  });

  return {
    busNumber: normalizedBus,
    tripType: normalizedType,
    serviceDate,
    tripId: trip._id.toString(),
    tripStatus: trip.status,
    capacity,
    totalStudents,
    expectedPassengers,
    actualPassengers: presentCount,
    presentCount,
    absentCount,
    notTravellingCount,
    notConfirmedCount,
    remainingSeats: Math.max(0, capacity - presentCount),
  };
}

/**
 * Joins a socket to only its server-verified rooms based on DB role, bus, and active cover duties.
 */
async function assignAuthorizedRooms(socket, user) {
  const roomsJoined = new Set();
  const today = getTodayDateString();

  await socket.join(userRoom(user._id));
  roomsJoined.add(userRoom(user._id));

  await socket.join(roleRoom(user.role));
  roomsJoined.add(roleRoom(user.role));

  if (user.role === "Admin") {
    const allBuses = await Bus.find({}, { busNumber: 1 }).lean();
    for (const b of allBuses) {
      await socket.join(busRoom(b.busNumber));
      await socket.join(busStaffRoom(b.busNumber));
      roomsJoined.add(busRoom(b.busNumber));
      roomsJoined.add(busStaffRoom(b.busNumber));
    }
    return Array.from(roomsJoined);
  }

  if (user.assignedBusNumber) {
    await socket.join(busRoom(user.assignedBusNumber));
    roomsJoined.add(busRoom(user.assignedBusNumber));
    if (user.role === "Driver" || user.role === "Faculty") {
      await socket.join(busStaffRoom(user.assignedBusNumber));
      roomsJoined.add(busStaffRoom(user.assignedBusNumber));
    }
  }

  if (user.role === "Faculty") {
    const coverDuties = await FacultyTemporaryAssignment.find({
      replacementFaculty: user._id,
      status: "ACTIVE",
      startDate: { $lte: today },
      endDate: { $gte: today },
    }).lean();
    for (const duty of coverDuties) {
      await socket.join(busRoom(duty.busNumber));
      await socket.join(busStaffRoom(duty.busNumber));
      roomsJoined.add(busRoom(duty.busNumber));
      roomsJoined.add(busStaffRoom(duty.busNumber));
    }
  }

  return Array.from(roomsJoined);
}

/**
 * Adds a live user (e.g., replacement faculty) to a newly authorized bus room immediately.
 */
export async function grantUserBusRoom(io, userId, busNumber) {
  if (!io || !userId || !busNumber) return;
  const sockets = await io.in(userRoom(userId)).fetchSockets();
  for (const s of sockets) {
    await s.join(busRoom(busNumber));
    if (s.data?.user?.role === "Faculty" || s.data?.user?.role === "Driver") {
      await s.join(busStaffRoom(busNumber));
    }
  }
}

/**
 * Adds all connected Admin sockets to a newly created bus room.
 */
export async function grantAdminBusRoom(io, busNumber) {
  if (!io || !busNumber) return;
  const sockets = await io.in(roleRoom("Admin")).fetchSockets();
  for (const s of sockets) {
    await s.join(busRoom(busNumber));
    await s.join(busStaffRoom(busNumber));
  }
}

/**
 * Emits a notification strictly to its authorized recipients without leaking across buses or roles.
 */
export function emitAuthorizedNotification(io, notice) {
  if (!io || !notice) return;
  const payload = typeof notice.toObject === "function" ? notice.toObject() : notice;
  const busNo = String(payload.busNumber || "").trim().toUpperCase();
  const targetRole = payload.targetRole || "All";

  if (targetRole === "Admin") {
    io.to(roleRoom("Admin")).emit("notification:new", payload);
    return;
  }

  if (busNo && busNo !== "ALL") {
    if (targetRole === "All") {
      io.to(busRoom(busNo)).to(roleRoom("Admin")).emit("notification:new", payload);
    } else if (targetRole === "Driver" || targetRole === "Faculty") {
      io.to(busStaffRoom(busNo)).to(roleRoom("Admin")).emit("notification:new", payload);
    } else {
      io.to(busRoom(busNo)).to(roleRoom("Admin")).emit("notification:new", payload);
    }
    return;
  }

  if (targetRole === "All") {
    io.emit("notification:new", payload);
  } else {
    io.to(roleRoom(targetRole)).to(roleRoom("Admin")).emit("notification:new", payload);
  }
}

export function initializeSocketServer(httpServer, { frontendUrl }) {
  const io = new SocketIOServer(httpServer, {
    pingInterval: 8000,
    pingTimeout: 5000,
    cors: {
      origin: frontendUrl,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  // 1. Authenticate every Socket.IO handshake using JWT and MongoDB user verification
  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || "";
      const token =
        socket.handshake.auth?.token ||
        (authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "");

      if (!token) {
        return next(new Error("Authentication required: missing JWT token."));
      }

      const decoded = jwt.verify(token, getJwtSecret());
      const userId = decoded.userId || decoded.id || decoded.sub;
      const user = await User.findById(userId).select("-password").lean();
      if (!user) {
        return next(new Error("Authentication failed: user account not found."));
      }

      socket.data.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        assignedBusNumber: user.assignedBusNumber || "",
      };
      return next();
    } catch {
      return next(new Error("Authentication failed: invalid or expired JWT token."));
    }
  });

  // 2. Assign server-derived rooms & block arbitrary client room tampering
  io.on("connection", async (socket) => {
    const user = socket.data.user;
    try {
      const dbUser = await User.findById(user.id).select("-password").lean();
      if (!dbUser) {
        socket.disconnect(true);
        return;
      }

      const rooms = await assignAuthorizedRooms(socket, dbUser);
      socket.emit("socket:ready", {
        userId: user.id,
        role: user.role,
        assignedBusNumber: dbUser.assignedBusNumber || "",
        rooms,
        connectedAt: new Date().toISOString(),
      });
    } catch (err) {
      socket.emit("socket:error", { message: "Failed to initialize authorized rooms." });
      socket.disconnect(true);
      return;
    }

    // Reject attempts to join arbitrary rooms from the client
    socket.on("joinRoom", () => {
      socket.emit("socket:error", {
        message: "Forbidden: room membership is enforced by server authorization.",
      });
    });

    // Authorized telemetry ping from Driver/Admin for their own bus only
    socket.on("driverLocationPing", async (payload) => {
      if (!payload || typeof payload.busNumber !== "string") {
        return;
      }
      const targetBus = payload.busNumber.trim().toUpperCase();
      if (
        user.role === "Admin" ||
        (user.role === "Driver" && user.assignedBusNumber.toUpperCase() === targetBus)
      ) {
        io.to(busRoom(targetBus)).to(roleRoom("Admin")).emit("busLocationPing", {
          ...payload,
          busNumber: targetBus,
          driverName: user.name,
        });
      } else {
        socket.emit("socket:error", {
          message: "Forbidden: only the assigned driver or admin may broadcast bus telemetry.",
        });
      }
    });
  });

  return io;
}
