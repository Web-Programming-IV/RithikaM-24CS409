export const ALLOWED_ROLES = ["Student", "Faculty", "Driver", "Admin"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

export function validateAuthForm(mode, values) {
  const errors = {};

  if (mode === "register") {
    const name = (values.name || "").trim();
    if (!name) {
      errors.name = "Full name is required.";
    } else if (name.length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    }
    if (values.role === "Student" && !(values.registerNumber || "").trim()) {
      errors.registerNumber = "Register number is required for students (e.g. 24CS409).";
    }
  }

  const email = (values.email || "").trim();
  if (!email) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address (for example: student@campusride.edu).";
  }

  const password = values.password || "";
  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters long.";
  }

  if (mode === "register") {
    if (!values.confirmPassword) {
      errors.confirmPassword = "Confirm your password.";
    } else if (values.confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }
  }

  if (!values.role) {
    errors.role = "Please select a campus role.";
  } else if (!ALLOWED_ROLES.includes(values.role)) {
    errors.role = `Invalid role '${values.role}'. Allowed: ${ALLOWED_ROLES.join(", ")}.`;
  }

  return errors;
}

export function validateBusForm(values) {
  const errors = {};
  if (!(values.busNumber || "").trim()) {
    errors.busNumber = "Bus number is required (e.g. CR-15).";
  }
  if (!(values.route || "").trim()) {
    errors.route = "Route description is required.";
  }
  if (!(values.departureTime || "").trim()) {
    errors.departureTime = "Departure time is required.";
  }
  if (!(values.arrivalTime || "").trim()) {
    errors.arrivalTime = "Arrival time is required.";
  }
  if (!(values.nextStop || "").trim()) {
    errors.nextStop = "Next stop is required.";
  }
  return errors;
}

export function validateCommuteRequestForm(values) {
  const errors = {};
  if (!values.type) {
    errors.type = "Select a request category.";
  }
  if (values.type === "Class Advisor Lateness Alert") {
    if (!(values.advisorEmail || "").trim()) {
      errors.advisorEmail = "Class advisor email is required.";
    } else if (!isValidEmail(values.advisorEmail)) {
      errors.advisorEmail = "Enter a valid class advisor email address.";
    }
  } else if (
    values.type === "Pickup Request" ||
    values.type === "Absence / Not Travelling"
  ) {
    if (!(values.stopName || "").trim()) {
      errors.stopName = "Boarding stop name is required.";
    }
  }
  if (!(values.message || "").trim()) {
    errors.message = "Please enter message details.";
  } else if (values.message.trim().length < 5) {
    errors.message = "Details must be at least 5 characters.";
  }
  return errors;
}

export function validateBroadcastForm(values) {
  const errors = {};
  if (!(values.title || "").trim() || values.title.trim().length < 3) {
    errors.title = "Alert title must be at least 3 characters.";
  }
  if (!(values.detail || "").trim() || values.detail.trim().length < 5) {
    errors.detail = "Alert details must be at least 5 characters.";
  }
  return errors;
}

export function validateTravelNoticeForm(values) {
  const errors = {};
  if (!(values.serviceDate || "").trim()) {
    errors.serviceDate = "Select a travel date.";
  }
  if (!(values.reason || "").trim()) {
    errors.reason = "Select a reason for not travelling.";
  }
  if (values.message && values.message.length > 400) {
    errors.message = "Message cannot exceed 400 characters.";
  }
  return errors;
}

export function validateLeaveRequestForm(values) {
  const errors = {};
  if (!(values.startDate || "").trim()) {
    errors.startDate = "Select a start date.";
  }
  if (!(values.endDate || "").trim()) {
    errors.endDate = "Select an end date.";
  } else if (values.startDate && values.endDate < values.startDate) {
    errors.endDate = "End date cannot be earlier than start date.";
  }
  if (!(values.reason || "").trim() || values.reason.trim().length < 3) {
    errors.reason = "Enter a reason (at least 3 characters).";
  }
  return errors;
}
