import mongoose from "mongoose";

export const ATTENDANCE_STATUSES = [
  "PRESENT",
  "ABSENT / NO SHOW",
  "NOT TRAVELLING",
  "NOT CONFIRMED",
];

const correctionEntrySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      required: true,
    },
    newStatus: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changedByName: {
      type: String,
      required: true,
      trim: true,
    },
    changedByRole: {
      type: String,
      required: true,
      trim: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const attendanceSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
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
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    registerNumber: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    serviceDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."],
      index: true,
    },
    tripType: {
      type: String,
      enum: ["MORNING", "EVENING"],
      required: true,
    },
    pickupStop: {
      type: String,
      default: "University Avenue",
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ATTENDANCE_STATUSES,
        message:
          "Attendance status must be PRESENT, ABSENT / NO SHOW, NOT TRAVELLING, or NOT CONFIRMED.",
      },
      default: "NOT CONFIRMED",
    },
    physicalVerified: {
      type: Boolean,
      default: false,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    markedByName: {
      type: String,
      default: "",
      trim: true,
    },
    markedByRole: {
      type: String,
      default: "",
      trim: true,
    },
    markedAt: {
      type: Date,
      default: null,
    },
    correctionHistory: {
      type: [correctionEntrySchema],
      default: [],
    },
  },
  { timestamps: true },
);

attendanceSchema.index({ trip: 1, student: 1 }, { unique: true });

const Attendance = mongoose.model("Attendance", attendanceSchema);

export default Attendance;
