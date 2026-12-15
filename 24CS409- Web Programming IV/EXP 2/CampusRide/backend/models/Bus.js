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
      default: "Not specified",
      trim: true,
    },
    status: {
      type: String,
      enum: ["On Time", "Delayed", "Approaching", "Out of Service"],
      default: "On Time",
      trim: true,
    },
    arrivalTime: {
      type: String,
      required: [true, "Arrival time is required."],
      trim: true,
    },
  },
  { timestamps: true },
);

const Bus = mongoose.model("Bus", busSchema);

export default Bus;
