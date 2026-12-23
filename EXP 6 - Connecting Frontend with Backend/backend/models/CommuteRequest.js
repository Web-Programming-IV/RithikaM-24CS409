import mongoose from "mongoose";

export const REQUEST_TYPES = [
  "Pickup Request",
  "Absence / Not Travelling",
  "Class Advisor Lateness Alert",
  "Transportation Complaint",
  "Faculty Message",
  "Issue Report",
];

const commuteRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    userEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    userRole: {
      type: String,
      required: true,
      enum: ["Student", "Faculty", "Driver", "Admin"],
    },
    type: {
      type: String,
      required: true,
      enum: REQUEST_TYPES,
    },
    busNumber: {
      type: String,
      default: "CR-08",
      trim: true,
      uppercase: true,
    },
    stopName: {
      type: String,
      default: "",
      trim: true,
    },
    advisorEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    message: {
      type: String,
      required: [true, "Message details are required."],
      trim: true,
      minlength: [5, "Please enter at least 5 characters."],
    },
    status: {
      type: String,
      enum: ["Pending", "Reviewed", "Resolved"],
      default: "Pending",
    },
  },
  { timestamps: true },
);

const CommuteRequest = mongoose.model("CommuteRequest", commuteRequestSchema);

export default CommuteRequest;
