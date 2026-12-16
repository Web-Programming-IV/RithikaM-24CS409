import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import {
  authenticateToken,
  authorizeRoles,
  getJwtSecret,
} from "../middleware/authMiddleware.js";
import User, { USER_ROLES } from "../models/User.js";

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "2h" },
  );
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    assignedBusNumber: user.assignedBusNumber,
    primaryStop: user.primaryStop,
    createdAt: user.createdAt,
  };
}

router.post("/register", async (request, response, next) => {
  try {
    const { name, email, password, role, assignedBusNumber, primaryStop } =
      request.body || {};

    if (!name || !email || !password || !role) {
      return response.status(400).json({
        message: "Name, email, password, and role are required.",
      });
    }

    if (!USER_ROLES.includes(role)) {
      return response.status(400).json({
        message: "Invalid role. Choose Student, Faculty, Driver, or Admin.",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return response.status(400).json({
        message: "Password must be at least 6 characters long.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return response.status(409).json({
        message: "An account with this email is already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      assignedBusNumber: assignedBusNumber || "CR-08",
      primaryStop: primaryStop || "University Avenue",
    });

    const token = createToken(user);
    return response.status(201).json({
      message: "Registration successful.",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const { email, password, role } = request.body || {};

    if (!email || !password) {
      return response.status(400).json({
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return response.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const passwordMatches = await bcrypt.compare(String(password), user.password);
    if (!passwordMatches) {
      return response.status(401).json({
        message: "Invalid email or password.",
      });
    }

    if (role && user.role !== role) {
      return response.status(403).json({
        message: `Account is registered as ${user.role}, not ${role}. Switch role or sign in with a ${role} account.`,
      });
    }

    const token = createToken(user);
    return response.status(200).json({
      message: "Login successful.",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authenticateToken, (request, response) => {
  return response.status(200).json({
    user: request.user,
  });
});

router.get(
  "/users",
  authenticateToken,
  authorizeRoles("Admin"),
  async (_request, response, next) => {
    try {
      const users = await User.find().sort({ createdAt: -1 });
      return response.status(200).json(users.map(sanitizeUser));
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
