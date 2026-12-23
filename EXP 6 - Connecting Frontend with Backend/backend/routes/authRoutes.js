import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import {
  authenticateToken,
  authorizeRoles,
  getJwtSecret,
} from "../middleware/authMiddleware.js";
import User, { USER_ROLES } from "../models/User.js";
import {
  validateLoginInput,
  validateRegistrationInput,
} from "../utils/validators.js";

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "4h" },
  );
}

export function sanitizeUser(user) {
  return {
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
    createdAt: user.createdAt,
  };
}

router.post("/register", async (request, response, next) => {
  try {
    const check = validateRegistrationInput(request.body);
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      return response.status(400).json({
        message: firstError,
        errors: check.errors,
      });
    }

    const existing = await User.findOne({ email: check.clean.email });
    if (existing) {
      return response.status(409).json({
        message: "This email address is already registered. Try signing in instead.",
        errors: {
          email: "An account with this email already exists.",
        },
      });
    }

    const hashedPassword = await bcrypt.hash(check.clean.password, 10);
    const user = await User.create({
      ...check.clean,
      password: hashedPassword,
    });

    const token = createToken(user);
    return response.status(201).json({
      message: "Registration completed successfully.",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const check = validateLoginInput(request.body);
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      return response.status(400).json({
        message: firstError,
        errors: check.errors,
      });
    }

    const user = await User.findOne({ email: check.clean.email }).select("+password");
    if (!user) {
      return response.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(check.clean.password, user.password);
    if (!isMatch) {
      return response.status(401).json({
        message: "Invalid email or password.",
      });
    }

    if (check.clean.role && user.role !== check.clean.role) {
      return response.status(403).json({
        message: `Role mismatch: this email belongs to a ${user.role} account, not ${check.clean.role}.`,
        errors: {
          role: `Registered role for this account is ${user.role}.`,
        },
      });
    }

    const token = createToken(user);
    return response.status(200).json({
      message: "Signed in successfully.",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authenticateToken, (request, response) => {
  return response.status(200).json({ user: request.user });
});

router.get(
  "/users",
  authenticateToken,
  authorizeRoles("Admin", "Driver", "Faculty"),
  async (request, response, next) => {
    try {
      const query =
        request.user.role === "Driver" || request.user.role === "Faculty"
          ? {
              role: { $in: ["Student", "Faculty"] },
              assignedBusNumber: request.user.assignedBusNumber,
            }
          : {};
      const users = await User.find(query).sort({ role: 1, name: 1 });
      return response.status(200).json(users.map(sanitizeUser));
    } catch (error) {
      return next(error);
    }
  },
);

router.put(
  "/users/:id/allocate",
  authenticateToken,
  authorizeRoles("Admin"),
  async (request, response, next) => {
    try {
      const { assignedBusNumber, primaryStop, role } = request.body || {};
      const update = {};
      if (assignedBusNumber && typeof assignedBusNumber === "string") {
        update.assignedBusNumber = assignedBusNumber.trim().toUpperCase();
      }
      if (primaryStop && typeof primaryStop === "string") {
        update.primaryStop = primaryStop.trim();
      }
      if (role) {
        if (!USER_ROLES.includes(role)) {
          return response.status(400).json({ message: "Invalid role specified." });
        }
        update.role = role;
      }

      const user = await User.findByIdAndUpdate(request.params.id, update, {
        returnDocument: "after",
        runValidators: true,
      });
      if (!user) {
        return response.status(404).json({ message: "User was not found." });
      }
      return response.status(200).json({
        message: `Updated allocation for ${user.name}.`,
        user: sanitizeUser(user),
      });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
