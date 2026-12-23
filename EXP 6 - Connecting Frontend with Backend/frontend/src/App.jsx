import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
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
    if (!user) {
      return undefined;
    }

    const socket = io("/", { transports: ["websocket", "polling"] });
    socket.on("busUpdated", fetchBuses);
    socket.on("busDeleted", fetchBuses);
    socket.on("notificationCreated", fetchNotifications);
    socket.on("requestCreated", fetchRequests);
    socket.on("leaveUpdated", fetchAssignments);

    return () => {
      socket.disconnect();
    };
  }, [user, fetchBuses, fetchNotifications, fetchRequests, fetchAssignments]);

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
