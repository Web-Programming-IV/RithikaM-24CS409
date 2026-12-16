import express from "express";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get(
  "/student",
  authenticateToken,
  authorizeRoles("Student"),
  (request, response) => {
    response.status(200).json({
      message: `Authorized Student workspace for ${request.user.name}.`,
      role: request.user.role,
    });
  },
);

router.get(
  "/faculty",
  authenticateToken,
  authorizeRoles("Faculty"),
  (request, response) => {
    response.status(200).json({
      message: `Authorized Faculty workspace for ${request.user.name}.`,
      role: request.user.role,
    });
  },
);

router.get(
  "/driver",
  authenticateToken,
  authorizeRoles("Driver"),
  (request, response) => {
    response.status(200).json({
      message: `Authorized Driver workspace for ${request.user.name}.`,
      role: request.user.role,
    });
  },
);

router.get(
  "/admin",
  authenticateToken,
  authorizeRoles("Admin"),
  (request, response) => {
    response.status(200).json({
      message: `Authorized Admin workspace for ${request.user.name}.`,
      role: request.user.role,
    });
  },
);

export default router;
