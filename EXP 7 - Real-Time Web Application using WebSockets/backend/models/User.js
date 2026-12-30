import mongoose from "mongoose";

export const USER_ROLES = ["Student", "Faculty", "Driver", "Admin"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters."],
      maxlength: [80, "Full name cannot exceed 80 characters."],
    },
    email: {
      type: String,
      required: [true, "Email address is required."],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please provide a valid email address."],
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      minlength: [6, "Password must be at least 6 characters."],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: "Role must be Student, Faculty, Driver, or Admin.",
      },
      required: [true, "User role is required."],
    },
    registerNumber: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
      index: true,
    },
    employeeId: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    assignedBusNumber: {
      type: String,
      default: "CR-08",
      trim: true,
      uppercase: true,
      index: true,
    },
    primaryStop: {
      type: String,
      default: "University Avenue",
      trim: true,
    },
    department: {
      type: String,
      default: "Computer Science and Engineering",
      trim: true,
    },
    advisorEmail: {
      type: String,
      default: "advisor.cse@campusride.edu",
      trim: true,
      lowercase: true,
    },
    isAvailableReplacement: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, assignedBusNumber: 1 });

const User = mongoose.model("User", userSchema);

export default User;
