import mongoose from "mongoose";

const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false },
);

const busSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, "Bus number is required."],
      trim: true,
      uppercase: true,
      unique: true,
    },
    route: {
      type: String,
      required: [true, "Route is required."],
      trim: true,
    },
    departureTime: {
      type: String,
      required: [true, "Departure time is required."],
      trim: true,
    },
    arrivalTime: {
      type: String,
      required: [true, "Arrival time is required."],
      trim: true,
    },
    status: {
      type: String,
      enum: ["On time", "Delayed", "Approaching", "Out of service"],
      default: "On time",
      trim: true,
    },
    nextStop: {
      type: String,
      required: [true, "Next stop is required."],
      trim: true,
    },
    driverName: {
      type: String,
      default: "Assigned Driver",
      trim: true,
    },
    driverEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    assignedDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    permanentFaculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    capacity: {
      type: Number,
      default: 45,
      min: 10,
      max: 80,
    },
    etaMinutes: {
      type: Number,
      default: 12,
      min: 1,
    },
    tripActive: {
      type: Boolean,
      default: false,
    },
    currentLat: {
      type: Number,
      default: 10.7795,
    },
    currentLng: {
      type: Number,
      default: 79.1462,
    },
    replacementBusNumber: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    stops: {
      type: [stopSchema],
      default: [],
    },
  },
  { timestamps: true },
);

const Bus = mongoose.model("Bus", busSchema);

export default Bus;
