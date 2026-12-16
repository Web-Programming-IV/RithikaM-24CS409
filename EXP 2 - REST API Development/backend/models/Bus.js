import mongoose from "mongoose";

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
      default: "07:45 AM",
      trim: true,
    },
    arrivalTime: {
      type: String,
      required: [true, "Arrival time is required."],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ["On time", "Delayed", "Approaching", "Out of service"],
        message:
          "Status must be one of: On time, Delayed, Approaching, Out of service.",
      },
      default: "On time",
      trim: true,
    },
    nextStop: {
      type: String,
      default: "Main Campus Gate",
      trim: true,
    },
  },
  { timestamps: true },
);

const Bus = mongoose.model("Bus", busSchema);

export default Bus;
