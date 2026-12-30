import mongoose from "mongoose";

export const TRAVEL_NOTICE_REASONS = [
  "Personal Reason",
  "Sick / Health Reason",
  "College Leave",
  "Family Function",
  "Online Class",
  "Other",
];

const studentTravelNoticeSchema = new mongoose.Schema(
  {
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
    pickupStop: {
      type: String,
      default: "",
      trim: true,
    },
    serviceDate: {
      type: String,
      required: [true, "Travel notice date is required."],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."],
      index: true,
    },
    reason: {
      type: String,
      enum: {
        values: TRAVEL_NOTICE_REASONS,
        message: "Select a valid reason for not travelling.",
      },
      required: [true, "Reason is required."],
    },
    message: {
      type: String,
      default: "",
      trim: true,
      maxlength: [400, "Message cannot exceed 400 characters."],
    },
    status: {
      type: String,
      enum: ["ACTIVE", "CANCELLED"],
      default: "ACTIVE",
    },
    cutoffAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

studentTravelNoticeSchema.index(
  { student: 1, serviceDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "ACTIVE" },
  },
);

const StudentTravelNotice = mongoose.model(
  "StudentTravelNotice",
  studentTravelNoticeSchema,
);

export default StudentTravelNotice;
