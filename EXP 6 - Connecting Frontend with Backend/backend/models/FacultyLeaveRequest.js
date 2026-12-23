import mongoose from "mongoose";

export const LEAVE_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

const facultyLeaveRequestSchema = new mongoose.Schema(
  {
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    facultyName: {
      type: String,
      required: true,
      trim: true,
    },
    facultyEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      required: true,
    },
    busNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    startDate: {
      type: String,
      required: [true, "Start date is required."],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD."],
    },
    endDate: {
      type: String,
      required: [true, "End date is required."],
      match: [/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD."],
    },
    reason: {
      type: String,
      required: [true, "Leave reason is required."],
      trim: true,
      minlength: [3, "Reason must be at least 3 characters."],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters."],
    },
    status: {
      type: String,
      enum: LEAVE_STATUSES,
      default: "PENDING",
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedByName: {
      type: String,
      default: "",
      trim: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNote: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true },
);

const FacultyLeaveRequest = mongoose.model(
  "FacultyLeaveRequest",
  facultyLeaveRequestSchema,
);

export default FacultyLeaveRequest;
