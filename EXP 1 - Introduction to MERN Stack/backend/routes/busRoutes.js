import express from "express";
import mongoose from "mongoose";
import Bus from "../models/Bus.js";

const router = express.Router();
const busFields = [
  "busNumber",
  "route",
  "departureTime",
  "arrivalTime",
  "status",
  "nextStop",
];

function asyncRoute(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

function readBusInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }

  return busFields.reduce((input, field) => {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      input[field] = body[field];
    }

    return input;
  }, {});
}

function isValidBusId(id, response) {
  if (mongoose.isValidObjectId(id)) {
    return true;
  }

  response.status(400).json({ message: "The bus ID is not valid." });
  return false;
}

router.get(
  "/",
  asyncRoute(async (_request, response) => {
    const buses = await Bus.find().sort({ busNumber: 1 });
    response.status(200).json(buses);
  }),
);

router.post(
  "/",
  asyncRoute(async (request, response) => {
    const busInput = readBusInput(request.body);

    if (!busInput) {
      return response
        .status(400)
        .json({ message: "The request body must be a JSON object." });
    }

    const bus = await Bus.create(busInput);
    return response.status(201).json(bus);
  }),
);

router.get(
  "/:id",
  asyncRoute(async (request, response) => {
    if (!isValidBusId(request.params.id, response)) {
      return;
    }

    const bus = await Bus.findById(request.params.id);
    if (!bus) {
      return response.status(404).json({ message: "Bus was not found." });
    }

    return response.status(200).json(bus);
  }),
);

router.put(
  "/:id",
  asyncRoute(async (request, response) => {
    if (!isValidBusId(request.params.id, response)) {
      return;
    }

    const busInput = readBusInput(request.body);
    if (!busInput || Object.keys(busInput).length === 0) {
      return response
        .status(400)
        .json({ message: "Provide at least one valid bus field to update." });
    }

    const bus = await Bus.findByIdAndUpdate(request.params.id, busInput, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!bus) {
      return response.status(404).json({ message: "Bus was not found." });
    }

    return response.status(200).json(bus);
  }),
);

router.delete(
  "/:id",
  asyncRoute(async (request, response) => {
    if (!isValidBusId(request.params.id, response)) {
      return;
    }

    const bus = await Bus.findByIdAndDelete(request.params.id);
    if (!bus) {
      return response.status(404).json({ message: "Bus was not found." });
    }

    return response
      .status(200)
      .json({ message: "Bus deleted successfully.", bus });
  }),
);

export default router;
