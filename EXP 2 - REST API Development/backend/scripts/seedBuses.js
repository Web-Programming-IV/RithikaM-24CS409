import dotenv from "dotenv";
import mongoose from "mongoose";
import Bus from "../models/Bus.js";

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
    nextStop: "North Park",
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

async function seedBuses() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI in backend/.env before seeding buses.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  await Bus.init();

  for (const sampleBus of sampleBuses) {
    const existingBus = await Bus.findOne({ busNumber: sampleBus.busNumber });
    if (existingBus) {
      console.log(`Skipped existing bus ${sampleBus.busNumber}.`);
      continue;
    }

    await Bus.create(sampleBus);
    console.log(`Added sample bus ${sampleBus.busNumber}.`);
  }

  await mongoose.disconnect();
  console.log("CampusRide EXP 2 sample buses ready.");
}

seedBuses().catch(async (error) => {
  console.error("Could not seed CampusRide buses:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
