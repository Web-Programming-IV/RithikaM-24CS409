import mongoose from "mongoose";

export const TRIP_TYPES = ["MORNING", "EVENING"];
export const TRIP_STATUSES = [
  "IN_PROGRESS",
  "ATTENDANCE_SUBMITTED",
  "DEPARTURE_CONFIRMED",
  "COMPLETED",
];

const tripSchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      required: [true, "Bus reference is required."],
      index: true,
    },
    busNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    tripType: {
      type: String,
      enum: TRIP_TYPES,
      required: [true, "Trip type (MORNING or EVENING) is required."],
    },
    serviceDate: {
      type: String,
      required: [true, "Service date (YYYY-MM-DD) is required."],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."],
      index: true,
    },
    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    status: {
      type: String,
      enum: TRIP_STATUSES,
      default: "IN_PROGRESS",
    },
    passengerCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    expectedPassengerCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    attendanceSubmittedAt: {
      type: Date,
      default: null,
    },
    attendanceSubmittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    departureConfirmedAt: {
      type: Date,
      default: null,
    },
    departureConfirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    departureNote: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true },
);

tripSchema.index({ bus: 1, tripType: 1, serviceDate: 1 }, { unique: true });

const Trip = mongoose.model("Trip", tripSchema);

export default Trip;
