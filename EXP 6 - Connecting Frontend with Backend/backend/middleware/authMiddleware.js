import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function getJwtSecret() {
  return process.env.JWT_SECRET || "campusride_exp6_dev_secret";
}

export async function authenticateToken(request, response, next) {
  const authHeader = request.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return response.status(401).json({
      message: "Access denied. Bearer token is required.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return response.status(401).json({
      message: "Access denied. Authentication token is missing.",
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.userId).lean();
    if (!user) {
      return response.status(401).json({
        message: "Account not found for the supplied token.",
      });
    }

    request.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      registerNumber: user.registerNumber || "",
      employeeId: user.employeeId || "",
      assignedBusNumber: user.assignedBusNumber,
      primaryStop: user.primaryStop,
      department: user.department,
      advisorEmail: user.advisorEmail,
      isAvailableReplacement: Boolean(user.isAvailableReplacement),
    };
    return next();
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "Session expired. Please sign in again."
        : "Invalid authentication token.";
    return response.status(401).json({ message });
  }
}

export function authorizeRoles(...allowedRoles) {
  return (request, response, next) => {
    if (!request.user) {
      return response.status(401).json({ message: "Authentication is required." });
    }
    if (!allowedRoles.includes(request.user.role)) {
      return response.status(403).json({
        message: `Access forbidden for role ${request.user.role}. Requires: ${allowedRoles.join(", ")}.`,
      });
    }
    return next();
  };
}
