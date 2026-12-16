import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Notification title is required."],
      trim: true,
    },
    detail: {
      type: String,
      required: [true, "Notification detail is required."],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "trip_start",
        "trip_end",
        "delay",
        "route_change",
        "replacement",
        "breakdown",
        "general",
      ],
      default: "general",
    },
    targetRole: {
      type: String,
      enum: ["All", "Student", "Faculty", "Driver", "Admin"],
      default: "All",
    },
    busNumber: {
      type: String,
      default: "ALL",
      trim: true,
      uppercase: true,
    },
    createdByName: {
      type: String,
      default: "CampusRide System",
      trim: true,
    },
  },
  { timestamps: true },
);

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
