import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Bus from "../models/Bus.js";
import User from "../models/User.js";

dotenv.config();

const sampleBuses = [
  {
    busNumber: "CR-08",
    route: "City Centre — Main Campus",
    departureTime: "07:45 AM",
    arrivalTime: "08:15 AM",
    status: "On time",
    nextStop: "University Avenue",
  },
  {
    busNumber: "CR-12",
    route: "North Park — Main Campus",
    departureTime: "08:00 AM",
    arrivalTime: "08:32 AM",
    status: "On time",
    nextStop: "Collectorate Stop",
  },
  {
    busNumber: "CR-03",
    route: "Lake Road — Main Campus",
    departureTime: "08:10 AM",
    arrivalTime: "08:48 AM",
    status: "Approaching",
    nextStop: "Lake Road Junction",
  },
];

const demoUsers = [
  {
    name: "Rithika M",
    email: "student@campusride.edu",
    password: "Password123!",
    role: "Student",
    assignedBusNumber: "CR-08",
    primaryStop: "University Avenue",
  },
  {
    name: "Dr. Priya S",
    email: "faculty@campusride.edu",
    password: "Password123!",
    role: "Faculty",
    assignedBusNumber: "CR-08",
    primaryStop: "Medical College Junction",
  },
  {
    name: "Karthik Raja",
    email: "driver@campusride.edu",
    password: "Password123!",
    role: "Driver",
    assignedBusNumber: "CR-08",
    primaryStop: "City Centre Terminal",
  },
  {
    name: "Transport Admin",
    email: "admin@campusride.edu",
    password: "Password123!",
    role: "Admin",
    assignedBusNumber: "CR-08",
    primaryStop: "Main Campus Gate",
  },
];

async function seedData() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required in backend/.env");
  }
  await mongoose.connect(process.env.MONGODB_URI);

  for (const bus of sampleBuses) {
    const exists = await Bus.findOne({ busNumber: bus.busNumber });
    if (!exists) {
      await Bus.create(bus);
      console.log(`Seeded bus ${bus.busNumber}`);
    }
  }

  for (const item of demoUsers) {
    const exists = await User.findOne({ email: item.email });
    if (!exists) {
      const hashedPassword = await bcrypt.hash(item.password, 10);
      await User.create({ ...item, password: hashedPassword });
      console.log(`Seeded ${item.role} user (${item.email})`);
    }
  }

  await mongoose.disconnect();
  console.log("EXP 4 seed complete.");
}

seedData().catch(async (error) => {
  console.error("Seed error:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
