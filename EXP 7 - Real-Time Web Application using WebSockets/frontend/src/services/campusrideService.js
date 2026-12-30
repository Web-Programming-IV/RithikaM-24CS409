import { apiRequest } from "../utils/apiClient.js";

export const TRAVEL_NOTICE_REASONS = [
  "Personal Reason",
  "Sick / Health Reason",
  "College Leave",
  "Family Function",
  "Online Class",
  "Other",
];

export function getTodayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const campusrideService = {
  // Student Travel Notices
  submitTravelNotice: (payload, onUnauthorized) =>
    apiRequest("/api/travel-notices", { method: "POST", body: JSON.stringify(payload) }, onUnauthorized),
  getMyTravelNotices: (onUnauthorized) =>
    apiRequest("/api/travel-notices/my", {}, onUnauthorized),
  updateTravelNotice: (id, payload, onUnauthorized) =>
    apiRequest(`/api/travel-notices/${id}`, { method: "PUT", body: JSON.stringify(payload) }, onUnauthorized),
  cancelTravelNotice: (id, onUnauthorized) =>
    apiRequest(`/api/travel-notices/${id}`, { method: "DELETE" }, onUnauthorized),
  getBusTravelNotices: (busNumber, date, onUnauthorized) => {
    const params = new URLSearchParams();
    if (busNumber) params.set("busNumber", busNumber);
    if (date) params.set("date", date);
    return apiRequest(`/api/travel-notices/bus?${params.toString()}`, {}, onUnauthorized);
  },

  // Trips & Attendance
  startTrip: (payload, onUnauthorized) =>
    apiRequest("/api/attendance/trips/start", { method: "POST", body: JSON.stringify(payload) }, onUnauthorized),
  getTripAttendance: ({ busNumber, tripType, date, search }, onUnauthorized) => {
    const params = new URLSearchParams();
    if (busNumber) params.set("busNumber", busNumber);
    if (tripType) params.set("tripType", tripType);
    if (date) params.set("date", date);
    if (search) params.set("search", search);
    return apiRequest(`/api/attendance/trip?${params.toString()}`, {}, onUnauthorized);
  },
  markAttendance: (payload, onUnauthorized) =>
    apiRequest("/api/attendance/mark", { method: "POST", body: JSON.stringify(payload) }, onUnauthorized),
  submitMorningAttendance: (tripId, onUnauthorized) =>
    apiRequest(`/api/attendance/trips/${tripId}/submit`, { method: "POST", body: JSON.stringify({}) }, onUnauthorized),
  confirmEveningDeparture: (tripId, departureNote, onUnauthorized) =>
    apiRequest(
      `/api/attendance/trips/${tripId}/confirm-departure`,
      { method: "POST", body: JSON.stringify({ departureNote }) },
      onUnauthorized,
    ),
  endTrip: (tripId, onUnauthorized) =>
    apiRequest(
      `/api/attendance/trips/${tripId}/end`,
      { method: "POST", body: JSON.stringify({}) },
      onUnauthorized,
    ),
  getMyAttendance: (onUnauthorized) =>
    apiRequest("/api/attendance/my", {}, onUnauthorized),
  getAttendanceSummary: (date, busNumber, onUnauthorized) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (busNumber) params.set("busNumber", busNumber);
    return apiRequest(`/api/attendance/summary?${params.toString()}`, {}, onUnauthorized);
  },

  // Faculty Leaves & Temporary Replacements
  submitLeaveRequest: (payload, onUnauthorized) =>
    apiRequest("/api/faculty-leaves", { method: "POST", body: JSON.stringify(payload) }, onUnauthorized),
  getMyLeaveData: (onUnauthorized) =>
    apiRequest("/api/faculty-leaves/my", {}, onUnauthorized),
  getPendingLeaves: (onUnauthorized) =>
    apiRequest("/api/faculty-leaves/pending", {}, onUnauthorized),
  getAllLeaves: (onUnauthorized) =>
    apiRequest("/api/faculty-leaves/all", {}, onUnauthorized),
  getAvailableReplacements: ({ startDate, endDate, excludeFacultyId }, onUnauthorized) => {
    const params = new URLSearchParams({ startDate, endDate, excludeFacultyId });
    return apiRequest(`/api/faculty-leaves/available-replacements?${params.toString()}`, {}, onUnauthorized);
  },
  decideLeaveRequest: (leaveId, payload, onUnauthorized) =>
    apiRequest(`/api/faculty-leaves/${leaveId}/decision`, { method: "POST", body: JSON.stringify(payload) }, onUnauthorized),
  getTemporaryAssignments: (date, onUnauthorized) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : "";
    return apiRequest(`/api/faculty-leaves/assignments${query}`, {}, onUnauthorized);
  },
};
