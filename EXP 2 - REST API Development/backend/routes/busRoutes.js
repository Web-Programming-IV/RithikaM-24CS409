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
    return { error: "The request body must be a JSON object." };
  }

  const unknownFields = Object.keys(body).filter(
    (field) => !busFields.includes(field),
  );
  if (unknownFields.length > 0) {
    return { error: `Unsupported bus field: ${unknownFields[0]}.` };
  }

  const input = {};
  for (const field of busFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }

    if (typeof body[field] !== "string" || body[field].trim().length === 0) {
      return { error: `${field} must be a non-empty string.` };
    }
    input[field] = body[field].trim();
  }

  return { input };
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
  asyncRoute(async (request, response) => {
    const filter = {};
    if (request.query.status && typeof request.query.status === "string") {
      filter.status = request.query.status.trim();
    }

    const buses = await Bus.find(filter).sort({ busNumber: 1 });
    response.status(200).json(buses);
  }),
);

router.post(
  "/",
  asyncRoute(async (request, response) => {
    const result = readBusInput(request.body);
    if (result.error) {
      return response.status(400).json({ message: result.error });
    }

    const bus = await Bus.create(result.input);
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

    const result = readBusInput(request.body);
    if (result.error) {
      return response.status(400).json({ message: result.error });
    }
    if (Object.keys(result.input).length === 0) {
      return response
        .status(400)
        .json({ message: "Provide at least one valid bus field to update." });
    }

    const bus = await Bus.findByIdAndUpdate(request.params.id, result.input, {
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
