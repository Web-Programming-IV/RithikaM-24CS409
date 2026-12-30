import mongoose from "mongoose";

const facultyTemporaryAssignmentSchema = new mongoose.Schema(
  {
    leaveRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FacultyLeaveRequest",
      required: true,
      unique: true,
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      required: true,
      index: true,
    },
    busNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    originalFaculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    originalFacultyName: {
      type: String,
      required: true,
      trim: true,
    },
    replacementFaculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    replacementFacultyName: {
      type: String,
      required: true,
      trim: true,
    },
    replacementFacultyEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    startDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD."],
    },
    endDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD."],
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedByName: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED", "CANCELLED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true },
);

facultyTemporaryAssignmentSchema.index({ bus: 1, startDate: 1, endDate: 1 });

const FacultyTemporaryAssignment = mongoose.model(
  "FacultyTemporaryAssignment",
  facultyTemporaryAssignmentSchema,
);

export default FacultyTemporaryAssignment;
