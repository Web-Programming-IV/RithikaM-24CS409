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
    },
    nextStop: {
      type: String,
      required: [true, "Next stop is required."],
      trim: true,
    },
  },
  { timestamps: true },
);

const Bus = mongoose.model("Bus", busSchema);

export default Bus;
