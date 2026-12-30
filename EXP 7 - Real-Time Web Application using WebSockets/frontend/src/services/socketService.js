import { io } from "socket.io-client";

export const SOCKET_EVENTS = {
  READY: "socket:ready",
  ERROR: "socket:error",
  TRIP_STARTED: "trip:started",
  TRIP_ENDED: "trip:ended",
  TRIP_STATUS_UPDATED: "trip:statusUpdated",
  ATTENDANCE_MARKED: "attendance:marked",
  ATTENDANCE_UPDATED: "attendance:updated",
  ATTENDANCE_SUBMITTED: "attendance:submitted",
  ATTENDANCE_SUMMARY_UPDATED: "attendance:summaryUpdated",
  DEPARTURE_AUTHORIZED: "attendance:departureAuthorized",
  TRAVEL_NOTICE_CREATED: "travelNotice:created",
  TRAVEL_NOTICE_UPDATED: "travelNotice:updated",
  TRAVEL_NOTICE_CANCELLED: "travelNotice:cancelled",
  FACULTY_LEAVE_SUBMITTED: "facultyLeave:submitted",
  FACULTY_LEAVE_APPROVED: "facultyLeave:approved",
  FACULTY_LEAVE_REJECTED: "facultyLeave:rejected",
  FACULTY_ASSIGNMENT_CREATED: "facultyAssignment:created",
  FACULTY_ASSIGNMENT_UPDATED: "facultyAssignment:updated",
  NOTIFICATION_NEW: "notification:new",
  BUS_UPDATED: "busUpdated",
  BUS_DELETED: "busDeleted",
  BUS_LOCATION_PING: "busLocationPing",
  REQUEST_CREATED: "requestCreated",
};

let socketInstance = null;
let activeToken = "";
let connectionState = "disconnected";
let hasConnectedBefore = false;
let networkCleanup = null;

const statusListeners = new Set();
const reconnectListeners = new Set();
const eventListenersMap = new Map(); // eventName -> Set<handler>

function notifyStatus(nextState, detail = "") {
  connectionState = nextState;
  for (const listener of statusListeners) {
    listener({ state: nextState, detail });
  }
}

function attachRegisteredListeners(socket) {
  for (const [eventName, handlers] of eventListenersMap.entries()) {
    for (const handler of handlers) {
      socket.off(eventName, handler);
      socket.on(eventName, handler);
    }
  }
}

export function connectSocket(token) {
  if (!token) {
    return null;
  }

  if (socketInstance && activeToken === token) {
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  disconnectSocket();
  activeToken = token;
  hasConnectedBefore = false;
  notifyStatus("connecting", "Authenticating WebSocket...");

  const socket = io("/", {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 600,
    reconnectionDelayMax: 4000,
  });

  socket.on("connect", () => {
    const isReconnect = hasConnectedBefore;
    hasConnectedBefore = true;
    notifyStatus(
      "connected",
      isReconnect ? "Reconnected · Synchronized with MongoDB" : "Real-Time Live",
    );
    if (isReconnect) {
      for (const cb of reconnectListeners) {
        cb();
      }
    }
  });

  socket.on("disconnect", (reason) => {
    if (reason === "io client disconnect") {
      notifyStatus("disconnected", "Offline");
    } else {
      notifyStatus("reconnecting", "Reconnecting...");
    }
  });

  socket.io.on("reconnect_attempt", () => {
    notifyStatus("reconnecting", "Reconnecting...");
  });

  socket.on("connect_error", (err) => {
    notifyStatus("error", err?.message || "WebSocket connection failed");
  });

  socket.on(SOCKET_EVENTS.ERROR, (payload) => {
    notifyStatus("error", payload?.message || "Socket authorization warning");
  });

  const handleBrowserOffline = () => {
    notifyStatus("reconnecting", "Network offline · waiting to reconnect...");
    if (socket.connected) {
      socket.io.engine?.close();
    }
  };
  const handleBrowserOnline = () => {
    notifyStatus("reconnecting", "Restoring WebSocket connection...");
    if (!socket.connected) {
      socket.connect();
    }
  };
  window.addEventListener("offline", handleBrowserOffline);
  window.addEventListener("online", handleBrowserOnline);
  networkCleanup = () => {
    window.removeEventListener("offline", handleBrowserOffline);
    window.removeEventListener("online", handleBrowserOnline);
  };

  attachRegisteredListeners(socket);
  socketInstance = socket;
  return socket;
}

export function disconnectSocket() {
  if (networkCleanup) {
    networkCleanup();
    networkCleanup = null;
  }
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
  activeToken = "";
  hasConnectedBefore = false;
  notifyStatus("disconnected", "Offline");
}

export function subscribeSocketEvent(eventName, handler) {
  if (!eventName || typeof handler !== "function") {
    return () => {};
  }
  if (!eventListenersMap.has(eventName)) {
    eventListenersMap.set(eventName, new Set());
  }
  eventListenersMap.get(eventName).add(handler);
  if (socketInstance) {
    socketInstance.off(eventName, handler);
    socketInstance.on(eventName, handler);
  }
  return () => {
    const set = eventListenersMap.get(eventName);
    if (set) {
      set.delete(handler);
      if (set.size === 0) {
        eventListenersMap.delete(eventName);
      }
    }
    if (socketInstance) {
      socketInstance.off(eventName, handler);
    }
  };
}

export function subscribeConnectionStatus(listener) {
  statusListeners.add(listener);
  listener({ state: connectionState, detail: "" });
  return () => {
    statusListeners.delete(listener);
  };
}

export function subscribeSocketReconnect(listener) {
  reconnectListeners.add(listener);
  return () => {
    reconnectListeners.delete(listener);
  };
}

export function getSocketConnectionState() {
  return connectionState;
}
