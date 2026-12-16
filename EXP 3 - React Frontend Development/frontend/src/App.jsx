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
import "./pages/Dashboard.css";

const validPages = new Set(["welcome", "roles", "login", "dashboard"]);

function readPageFromUrl() {
  const page = window.location.pathname.replace(/^\/+|\/+$/g, "");
  return validPages.has(page) ? page : "welcome";
}

function App() {
  const [page, setPage] = useState(readPageFromUrl);
  const [selectedRole, setSelectedRole] = useState(
    () => window.sessionStorage.getItem("campusride-exp3-role") || "",
  );
  const [user, setUser] = useState(() => {
    const saved = window.sessionStorage.getItem("campusride-exp3-user");
    return saved ? JSON.parse(saved) : { name: "CampusRide User", email: "" };
  });

  const [apiState, setApiState] = useState("checking");
  const [apiMessage, setApiMessage] = useState("Checking CampusRide API...");
  const [buses, setBuses] = useState([]);
  const [busesLoading, setBusesLoading] = useState(true);
  const [busesError, setBusesError] = useState("");

  useEffect(() => {
    function handlePopState() {
      setPage(readPageFromUrl());
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const fetchBuses = useCallback(async () => {
    setBusesLoading(true);
    setBusesError("");
    try {
      const response = await fetch("/api/buses");
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Could not load buses from API.");
      }
      if (!Array.isArray(result)) {
        throw new Error("Unexpected response from /api/buses.");
      }
      setBuses(result);
    } catch (err) {
      setBusesError(err.message);
    } finally {
      setBusesLoading(false);
    }
  }, []);

  useEffect(() => {
    async function checkHealth() {
      try {
        const response = await fetch("/api/health");
        const result = await response.json();
        setApiState(result.database === "connected" ? "connected" : "degraded");
        setApiMessage(result.message || "CampusRide API reachable.");
      } catch {
        setApiState("error");
        setApiMessage("API offline. Start EXP 2 or EXP 1 backend on port 5001.");
      }
    }
    checkHealth();
    fetchBuses();
  }, [fetchBuses]);

  useEffect(() => {
    if ((page === "login" || page === "dashboard") && !selectedRole) {
      navigate("roles");
    }
  }, [page, selectedRole]);

  function navigate(nextPage) {
    const nextPath = nextPage === "welcome" ? "/" : `/${nextPage}`;
    window.history.pushState({}, "", nextPath);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectRole(role) {
    window.sessionStorage.setItem("campusride-exp3-role", role);
    setSelectedRole(role);
    navigate("login");
  }

  function quickOpenRole(role) {
    window.sessionStorage.setItem("campusride-exp3-role", role);
    const defaultUser = {
      name:
        role === "Student"
          ? "Rithika M"
          : role === "Faculty"
            ? "Dr. Priya S"
            : role === "Driver"
              ? "Karthik Raja"
              : "Transport Admin",
      email: `${role.toLowerCase()}@college.edu`,
    };
    window.sessionStorage.setItem("campusride-exp3-user", JSON.stringify(defaultUser));
    setSelectedRole(role);
    setUser(defaultUser);
    navigate("dashboard");
  }

  function completeLogin(profile) {
    window.sessionStorage.setItem("campusride-exp3-user", JSON.stringify(profile));
    setUser(profile);
    navigate("dashboard");
  }

  function logout() {
    window.sessionStorage.removeItem("campusride-exp3-role");
    window.sessionStorage.removeItem("campusride-exp3-user");
    setSelectedRole("");
    navigate("welcome");
  }

  function renderDashboard() {
    const commonProps = {
      user,
      buses,
      loading: busesLoading,
      error: busesError,
      onRetry: fetchBuses,
      onReloadBuses: fetchBuses,
      onLogout: logout,
    };

    if (selectedRole === "Faculty") {
      return <FacultyDashboard {...commonProps} />;
    }
    if (selectedRole === "Driver") {
      return <DriverDashboard {...commonProps} />;
    }
    if (selectedRole === "Admin") {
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
            onGetStarted={() => navigate("roles")}
            onQuickRole={quickOpenRole}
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
            role={selectedRole}
            onBack={() => navigate("roles")}
            onLogin={completeLogin}
          />
        )}
        {page === "dashboard" && renderDashboard()}
      </main>

      {page !== "dashboard" && <Footer />}
    </>
  );
}

export default App;
