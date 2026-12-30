import { USER_ROLES } from "../models/User.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== "string" || !DATE_REGEX.test(dateStr.trim())) {
    return false;
  }
  const parsed = new Date(`${dateStr.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function validateRegistrationInput(body) {
  const errors = {};
  const data = body && typeof body === "object" ? body : {};

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const role = typeof data.role === "string" ? data.role.trim() : "";
  const registerNumber =
    typeof data.registerNumber === "string"
      ? data.registerNumber.trim().toUpperCase()
      : "";

  if (!name) {
    errors.name = "Full name is required.";
  } else if (name.length < 2) {
    errors.name = "Full name must be at least 2 characters.";
  }

  if (!email) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address (e.g. name@campusride.edu).";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters long.";
  }

  if (!role) {
    errors.role = "User role is required.";
  } else if (!USER_ROLES.includes(role)) {
    errors.role = `Invalid role '${role}'. Allowed roles: ${USER_ROLES.join(", ")}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    clean: {
      name,
      email,
      password,
      role,
      registerNumber,
      assignedBusNumber:
        typeof data.assignedBusNumber === "string" && data.assignedBusNumber.trim()
          ? data.assignedBusNumber.trim().toUpperCase()
          : "CR-08",
      primaryStop:
        typeof data.primaryStop === "string" && data.primaryStop.trim()
          ? data.primaryStop.trim()
          : "University Avenue",
    },
  };
}

export function validateLoginInput(body) {
  const errors = {};
  const data = body && typeof body === "object" ? body : {};

  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const role = typeof data.role === "string" ? data.role.trim() : "";

  if (!email) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters long.";
  }

  if (role && !USER_ROLES.includes(role)) {
    errors.role = `Invalid role '${role}'. Allowed roles: ${USER_ROLES.join(", ")}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    clean: { email, password, role },
  };
}
