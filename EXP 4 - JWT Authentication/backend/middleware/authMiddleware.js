import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function getJwtSecret() {
  return process.env.JWT_SECRET || "campusride_dev_secret_key";
}

export async function authenticateToken(request, response, next) {
  const authHeader = request.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return response.status(401).json({
      message: "Access denied. Missing Bearer authentication token.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return response.status(401).json({
      message: "Access denied. Authentication token is empty.",
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.userId).lean();
    if (!user) {
      return response.status(401).json({
        message: "Authentication failed. User account no longer exists.",
      });
    }

    request.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      assignedBusNumber: user.assignedBusNumber,
      primaryStop: user.primaryStop,
    };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return response.status(401).json({
        message: "Session expired. Please sign in again.",
      });
    }
    return response.status(401).json({
      message: "Invalid authentication token. Access rejected.",
    });
  }
}

export function authorizeRoles(...allowedRoles) {
  return (request, response, next) => {
    if (!request.user) {
      return response.status(401).json({
        message: "Authentication is required.",
      });
    }

    if (!allowedRoles.includes(request.user.role)) {
      return response.status(403).json({
        message: `Forbidden. Requires role: ${allowedRoles.join(" or ")}. Current role: ${request.user.role}.`,
      });
    }

    return next();
  };
}
