import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Bus from "../models/Bus.js";
import CommuteRequest from "../models/CommuteRequest.js";
import Notification from "../models/Notification.js";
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
    driverName: "Karthik Raja",
    driverEmail: "driver@campusride.edu",
    capacity: 48,
    etaMinutes: 11,
    tripActive: true,
    currentLat: 10.7795,
    currentLng: 79.1462,
    stops: [
      { name: "City Centre Terminal", time: "07:45 AM", lat: 10.7867, lng: 79.1378 },
      { name: "University Avenue", time: "07:58 AM", lat: 10.7795, lng: 79.1462 },
      { name: "Medical College Junction", time: "08:06 AM", lat: 10.7712, lng: 79.1538 },
      { name: "Main Campus Gate", time: "08:15 AM", lat: 10.7641, lng: 79.1625 },
    ],
  },
  {
    busNumber: "CR-12",
    route: "North Park — Main Campus",
    departureTime: "08:00 AM",
    arrivalTime: "08:32 AM",
    status: "On time",
    nextStop: "Collectorate Stop",
    driverName: "Senthil Nathan",
    driverEmail: "driver2@campusride.edu",
    capacity: 45,
    etaMinutes: 18,
    tripActive: false,
    currentLat: 10.7991,
    currentLng: 79.1444,
    stops: [
      { name: "North Park Stand", time: "08:00 AM", lat: 10.7991, lng: 79.1444 },
      { name: "Collectorate Stop", time: "08:14 AM", lat: 10.7852, lng: 79.1501 },
      { name: "Engineering Block", time: "08:25 AM", lat: 10.7724, lng: 79.1589 },
      { name: "Main Campus Gate", time: "08:32 AM", lat: 10.7641, lng: 79.1625 },
    ],
  },
  {
    busNumber: "CR-03",
    route: "Lake Road — Main Campus",
    departureTime: "08:10 AM",
    arrivalTime: "08:48 AM",
    status: "Approaching",
    nextStop: "Lake Road Junction",
    driverName: "Muruganandam S",
    driverEmail: "driver3@campusride.edu",
    capacity: 50,
    etaMinutes: 7,
    tripActive: true,
    currentLat: 10.7704,
    currentLng: 79.1369,
    stops: [
      { name: "Lake Road Bus Bay", time: "08:10 AM", lat: 10.7748, lng: 79.1235 },
      { name: "Lake Road Junction", time: "08:22 AM", lat: 10.7704, lng: 79.1369 },
      { name: "South Bypass Circle", time: "08:36 AM", lat: 10.7662, lng: 79.1495 },
      { name: "Main Campus Gate", time: "08:48 AM", lat: 10.7641, lng: 79.1625 },
    ],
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
    department: "Computer Science and Engineering",
    advisorEmail: "advisor.cse@campusride.edu",
  },
  {
    name: "Aravind Kumar",
    email: "aravind.student@campusride.edu",
    password: "Password123!",
    role: "Student",
    assignedBusNumber: "CR-08",
    primaryStop: "City Centre Terminal",
    department: "Computer Science and Engineering",
    advisorEmail: "advisor.cse@campusride.edu",
  },
  {
    name: "Dr. Priya S",
    email: "faculty@campusride.edu",
    password: "Password123!",
    role: "Faculty",
    assignedBusNumber: "CR-08",
    primaryStop: "Medical College Junction",
    department: "Computer Science and Engineering",
  },
  {
    name: "Karthik Raja",
    email: "driver@campusride.edu",
    password: "Password123!",
    role: "Driver",
    assignedBusNumber: "CR-08",
    primaryStop: "City Centre Terminal",
    department: "Campus Fleet",
  },
  {
    name: "Transport Admin",
    email: "admin@campusride.edu",
    password: "Password123!",
    role: "Admin",
    assignedBusNumber: "CR-08",
    primaryStop: "Main Campus Gate",
    department: "Transport Office",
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

  let studentUser = null;
  for (const item of demoUsers) {
    let user = await User.findOne({ email: item.email });
    if (!user) {
      const hashedPassword = await bcrypt.hash(item.password, 10);
      user = await User.create({ ...item, password: hashedPassword });
      console.log(`Seeded ${item.role}: ${item.email}`);
    }
    if (item.email === "student@campusride.edu") {
      studentUser = user;
    }
  }

  if ((await Notification.countDocuments()) === 0) {
    await Notification.insertMany([
      {
        title: "Bus CR-08 trip started",
        detail: "Morning service departed City Centre Terminal on schedule.",
        category: "trip_start",
        targetRole: "All",
        busNumber: "CR-08",
        createdByName: "Karthik Raja",
      },
      {
        title: "North Park pickup reminder",
        detail: "Bus CR-12 departs at 08:00 AM sharp from North Park Stand.",
        category: "general",
        targetRole: "Student",
        busNumber: "CR-12",
        createdByName: "Transport Admin",
      },
    ]);
    console.log("Seeded initial notifications.");
  }

  if ((await CommuteRequest.countDocuments()) === 0 && studentUser) {
    await CommuteRequest.insertMany([
      {
        userId: studentUser._id,
        userName: studentUser.name,
        userEmail: studentUser.email,
        userRole: "Student",
        type: "Pickup Request",
        busNumber: "CR-08",
        stopName: "University Avenue",
        message: "Waiting at University Avenue east shelter, please allow 2 minutes.",
        status: "Pending",
      },
    ]);
    console.log("Seeded sample commute request.");
  }

  await mongoose.disconnect();
  console.log("EXP 5 seed complete.");
}

seedData().catch(async (err) => {
  console.error("EXP 5 seed error:", err.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
