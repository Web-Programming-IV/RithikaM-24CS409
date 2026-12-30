import { useCallback, useEffect, useState } from "react";
import Footer from "./components/Footer.jsx";
import Navbar from "./components/Navbar.jsx";
import Login from "./pages/Login.jsx";
import RoleSelection from "./pages/RoleSelection.jsx";
import Welcome from "./pages/Welcome.jsx";
import AdminDashboard from "./pages/dashboards/AdminDashboard.jsx";
import DriverDashboard from "./pages/dashboards/DriverDashboard.jsx";
import FacultyDashboard from "./pages/dashboards/FacultyDashboard.jsx";
import StudentDashboard from "./pages/dashboards/StudentDashboard.jsx";
import {
  campusrideService,
  getTodayDate,
} from "./services/campusrideService.js";
import {
  connectSocket,
  disconnectSocket,
  SOCKET_EVENTS,
  subscribeConnectionStatus,
  subscribeSocketEvent,
  subscribeSocketReconnect,
} from "./services/socketService.js";
import {
  apiRequest,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from "./utils/apiClient.js";
import "./pages/Dashboard.css";

const validPages = new Set(["welcome", "roles", "login", "dashboard"]);

function readPageFromUrl() {
  const page = window.location.pathname.replace(/^\/+|\/+$/g, "");
  return validPages.has(page) ? page : "welcome";
}

function App() {
  const [page, setPage] = useState(readPageFromUrl);
  const [selectedRole, setSelectedRole] = useState(
    () => getStoredUser()?.role || window.sessionStorage.getItem("campusride-exp6-role") || "",
  );
  const [user, setUser] = useState(getStoredUser);
  const [authNotice, setAuthNotice] = useState("");
  const [apiState, setApiState] = useState("checking");
  const [apiMessage, setApiMessage] = useState("Checking CampusRide API...");
  const [buses, setBuses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [requests, setRequests] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [busesLoading, setBusesLoading] = useState(false);
  const [busesError, setBusesError] = useState("");
  const [socketStatus, setSocketStatus] = useState("disconnected");
  const [lastLiveEvent, setLastLiveEvent] = useState("");
  const [realtimeTick, setRealtimeTick] = useState(0);
  const [latestSummaries, setLatestSummaries] = useState({});

  function navigate(nextPage) {
    const nextPath = nextPage === "welcome" ? "/" : `/${nextPage}`;
    window.history.pushState({}, "", nextPath);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const handleUnauthorized = useCallback((message) => {
    clearAuthSession();
    setUser(null);
    setBuses([]);
    setNotifications([]);
    setRequests([]);
    setAssignments([]);
    setAuthNotice(message || "Session expired. Please sign in again.");
    navigate("login");
  }, []);

  const fetchBuses = useCallback(async () => {
    if (!getStoredToken()) {
      return;
    }
    setBusesLoading(true);
    setBusesError("");
    try {
      const data = await apiRequest("/api/buses", {}, handleUnauthorized);
      setBuses(Array.isArray(data) ? data : []);
    } catch (err) {
      setBusesError(err.message);
    } finally {
      setBusesLoading(false);
    }
  }, [handleUnauthorized]);

  const fetchNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      return;
    }
    try {
      const data = await apiRequest("/api/notifications", {}, handleUnauthorized);
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      // Handled gracefully
    }
  }, [handleUnauthorized]);

  const fetchRequests = useCallback(async () => {
    if (!getStoredToken()) {
      return;
    }
    try {
      const data = await apiRequest("/api/requests", {}, handleUnauthorized);
      setRequests(Array.isArray(data) ? data : []);
    } catch {
      // Handled gracefully
    }
  }, [handleUnauthorized]);

  const fetchAssignments = useCallback(async () => {
    if (!getStoredToken()) {
      return;
    }
    try {
      const data = await campusrideService.getTemporaryAssignments(
        getTodayDate(),
        handleUnauthorized,
      );
      setAssignments(Array.isArray(data) ? data : []);
    } catch {
      // Handled gracefully
    }
  }, [handleUnauthorized]);

  const loadWorkspaceData = useCallback(async () => {
    await Promise.all([
      fetchBuses(),
      fetchNotifications(),
      fetchRequests(),
      fetchAssignments(),
    ]);
  }, [fetchBuses, fetchNotifications, fetchRequests, fetchAssignments]);

  useEffect(() => {
    function handlePopState() {
      setPage(readPageFromUrl());
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/health");
        const health = await res.json();
        setApiState(health.database === "connected" ? "connected" : "degraded");
        setApiMessage(health.message || "CampusRide Full-Stack API connected.");
      } catch {
        setApiState("error");
        setApiMessage("API offline. Start EXP 6 backend on port 5001.");
      }

      if (getStoredToken()) {
        try {
          const me = await apiRequest("/api/auth/me", {}, handleUnauthorized);
          setUser(me.user);
          setSelectedRole(me.user.role);
          await loadWorkspaceData();
        } catch {
          // Handled by handleUnauthorized
        }
      }
    }
    init();
  }, [handleUnauthorized, loadWorkspaceData]);

  useEffect(() => {
    const token = getStoredToken();
    if (!user || !token) {
      disconnectSocket();
      setLastLiveEvent("");
      return undefined;
    }

    connectSocket(token);
    const unsubStatus = subscribeConnectionStatus(({ state, detail }) => {
      setSocketStatus(state);
      if (detail) {
        setLastLiveEvent(detail);
      }
    });

    const bumpSync = (label) => {
      if (label) {
        setLastLiveEvent(label);
      }
      setRealtimeTick((prev) => prev + 1);
    };

    const unsubReconnect = subscribeSocketReconnect(() => {
      loadWorkspaceData();
      bumpSync("Reconnected · synchronized with MongoDB");
    });

    const unsubs = [
      subscribeSocketEvent(SOCKET_EVENTS.BUS_UPDATED, (bus) => {
        if (bus?._id) {
          setBuses((prev) =>
            prev.some((b) => b._id === bus._id)
              ? prev.map((b) => (b._id === bus._id ? bus : b))
              : [...prev, bus],
          );
          bumpSync(`Bus ${bus.busNumber} telemetry updated`);
        } else {
          fetchBuses();
          bumpSync("Fleet schedule updated");
        }
      }),
      subscribeSocketEvent(SOCKET_EVENTS.BUS_DELETED, ({ id, busNumber }) => {
        if (id) {
          setBuses((prev) => prev.filter((b) => b._id !== id));
        }
        bumpSync(`Bus ${busNumber || ""} removed`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.BUS_LOCATION_PING, (ping) => {
        if (ping?.busNumber) {
          setBuses((prev) =>
            prev.map((b) =>
              b.busNumber === ping.busNumber
                ? {
                    ...b,
                    currentLat: ping.lat ?? ping.currentLat ?? b.currentLat,
                    currentLng: ping.lng ?? ping.currentLng ?? b.currentLng,
                    nextStop: ping.nextStop || b.nextStop,
                  }
                : b,
            ),
          );
          setLastLiveEvent(`Live GPS ping from Bus ${ping.busNumber}`);
        }
      }),
      subscribeSocketEvent(SOCKET_EVENTS.NOTIFICATION_NEW, (notice) => {
        if (notice?._id) {
          setNotifications((prev) =>
            prev.some((n) => n._id === notice._id)
              ? prev
              : [notice, ...prev].slice(0, 40),
          );
          setLastLiveEvent(notice.title || "New campus notification");
        } else {
          fetchNotifications();
        }
      }),
      subscribeSocketEvent(SOCKET_EVENTS.REQUEST_CREATED, (reqItem) => {
        if (reqItem?._id) {
          setRequests((prev) =>
            prev.some((r) => r._id === reqItem._id) ? prev : [reqItem, ...prev],
          );
        } else {
          fetchRequests();
        }
        bumpSync(`New request from ${reqItem?.userName || "rider"}`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.TRIP_STARTED, (p) => {
        fetchBuses();
        bumpSync(`Bus ${p?.busNumber} ${p?.tripType?.toLowerCase() || ""} trip started`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.TRIP_ENDED, (p) => {
        fetchBuses();
        bumpSync(`Bus ${p?.busNumber} ${p?.tripType?.toLowerCase() || ""} trip ended`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.TRIP_STATUS_UPDATED, (p) => {
        fetchBuses();
        bumpSync(`Trip updated · Bus ${p?.busNumber} (${p?.status})`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.ATTENDANCE_SUMMARY_UPDATED, (summary) => {
        if (summary?.busNumber) {
          setLatestSummaries((prev) => ({
            ...prev,
            [`${summary.busNumber}:${summary.tripType || "MORNING"}`]: summary,
          }));
        }
        bumpSync(
          `Passenger count synced · Bus ${summary?.busNumber || ""} (${summary?.presentCount ?? 0} boarded)`,
        );
      }),
      subscribeSocketEvent(SOCKET_EVENTS.ATTENDANCE_MARKED, (p) => {
        if (p?.counts?.busNumber) {
          setLatestSummaries((prev) => ({
            ...prev,
            [`${p.counts.busNumber}:${p.counts.tripType || "MORNING"}`]: p.counts,
          }));
        }
        bumpSync(`Attendance marked · Bus ${p?.busNumber || ""}`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.ATTENDANCE_UPDATED, () => {
        bumpSync("Attendance record updated");
      }),
      subscribeSocketEvent(SOCKET_EVENTS.ATTENDANCE_SUBMITTED, (p) => {
        bumpSync(`Morning attendance submitted · Bus ${p?.busNumber || ""}`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.DEPARTURE_AUTHORIZED, (p) => {
        bumpSync(`Evening departure authorized · Bus ${p?.busNumber || ""}`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.TRAVEL_NOTICE_CREATED, (n) => {
        bumpSync(`Not Travelling notice · ${n?.studentName || "Student"} (${n?.busNumber || ""})`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.TRAVEL_NOTICE_UPDATED, (n) => {
        bumpSync(`Travel notice updated · ${n?.studentName || "Student"}`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.TRAVEL_NOTICE_CANCELLED, (n) => {
        bumpSync(`Travel notice cancelled · ${n?.studentName || "Student"}`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.FACULTY_LEAVE_SUBMITTED, (l) => {
        bumpSync(`Faculty leave submitted · ${l?.facultyName || ""} (${l?.busNumber || ""})`);
      }),
      subscribeSocketEvent(SOCKET_EVENTS.FACULTY_LEAVE_APPROVED, () => {
        fetchAssignments();
        bumpSync("Faculty leave approved");
      }),
      subscribeSocketEvent(SOCKET_EVENTS.FACULTY_LEAVE_REJECTED, () => {
        bumpSync("Faculty leave rejected");
      }),
      subscribeSocketEvent(SOCKET_EVENTS.FACULTY_ASSIGNMENT_CREATED, (a) => {
        fetchAssignments();
        bumpSync(
          `Temporary faculty replacement: ${a?.replacementFacultyName || ""} (${a?.busNumber || ""})`,
        );
      }),
      subscribeSocketEvent(SOCKET_EVENTS.FACULTY_ASSIGNMENT_UPDATED, () => {
        fetchAssignments();
        bumpSync("Temporary faculty assignment updated");
      }),
    ];

    return () => {
      unsubStatus();
      unsubReconnect();
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [
    user,
    fetchBuses,
    fetchNotifications,
    fetchRequests,
    fetchAssignments,
    loadWorkspaceData,
  ]);

  useEffect(() => {
    if (page === "dashboard" && (!user || !getStoredToken())) {
      navigate(selectedRole ? "login" : "roles");
    } else if (page === "login" && !selectedRole) {
      navigate("roles");
    }
  }, [page, selectedRole, user]);

  function selectRole(role) {
    window.sessionStorage.setItem("campusride-exp6-role", role);
    setSelectedRole(role);
    setAuthNotice("");
    navigate("login");
  }

  async function handleAuthenticated(token, authenticatedUser) {
    saveAuthSession(token, authenticatedUser);
    window.sessionStorage.setItem("campusride-exp6-role", authenticatedUser.role);
    setUser(authenticatedUser);
    setSelectedRole(authenticatedUser.role);
    setAuthNotice("");
    navigate("dashboard");
    await loadWorkspaceData();
  }

  function logout() {
    clearAuthSession();
    window.sessionStorage.removeItem("campusride-exp6-role");
    setUser(null);
    setSelectedRole("");
    setBuses([]);
    setNotifications([]);
    setRequests([]);
    setAssignments([]);
    setAuthNotice("");
    navigate("welcome");
  }

  function renderDashboard() {
    if (!user) {
      return null;
    }

    const commonProps = {
      user,
      buses,
      notifications,
      requests,
      assignments,
      socketStatus,
      lastLiveEvent,
      realtimeTick,
      latestSummaries,
      loading: busesLoading,
      error: busesError,
      onRetry: fetchBuses,
      onReloadBuses: fetchBuses,
      onRefreshNotifications: fetchNotifications,
      onRefreshRequests: fetchRequests,
      onRefreshAssignments: fetchAssignments,
      onUnauthorized: handleUnauthorized,
      onLogout: logout,
    };

    if (user.role === "Faculty") {
      return <FacultyDashboard {...commonProps} />;
    }
    if (user.role === "Driver") {
      return <DriverDashboard {...commonProps} />;
    }
    if (user.role === "Admin") {
      return <AdminDashboard {...commonProps} />;
    }
    return <StudentDashboard {...commonProps} />;
  }

  return (
    <>
      {page !== "dashboard" && (
        <Navbar
          currentPage={page}
          onNavigate={navigate}
          onScrollTo={(id) =>
            document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })
          }
        />
      )}

      <main>
        {page === "welcome" && (
          <Welcome
            apiState={apiState}
            apiMessage={apiMessage}
            onGetStarted={() => navigate(user ? "dashboard" : "roles")}
            onQuickRole={selectRole}
          />
        )}
        {page === "roles" && (
          <RoleSelection
            onSelectRole={selectRole}
            onBack={() => navigate("welcome")}
          />
        )}
        {page === "login" && (
          <Login
            role={selectedRole || "Student"}
            initialNotice={authNotice}
            onBack={() => navigate("roles")}
            onAuthenticated={handleAuthenticated}
          />
        )}
        {page === "dashboard" && renderDashboard()}
      </main>

      {page !== "dashboard" && <Footer />}
    </>
  );
}

export default App;
