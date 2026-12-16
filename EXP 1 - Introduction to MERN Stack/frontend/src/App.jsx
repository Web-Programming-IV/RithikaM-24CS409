import { useEffect, useState } from "react";
import Footer from "./components/Footer.jsx";
import Navbar from "./components/Navbar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Login from "./pages/Login.jsx";
import RoleSelection from "./pages/RoleSelection.jsx";
import Welcome from "./pages/Welcome.jsx";

const validPages = new Set(["welcome", "roles", "login", "dashboard"]);

function readPageFromUrl() {
  const page = window.location.pathname.replace(/^\/+|\/+$/g, "");
  return validPages.has(page) ? page : "welcome";
}

function App() {
  const [page, setPage] = useState(readPageFromUrl);
  const [selectedRole, setSelectedRole] = useState(
    () => window.sessionStorage.getItem("campusride-role") || "",
  );
  const [email, setEmail] = useState("");
  const [apiState, setApiState] = useState("checking");
  const [apiMessage, setApiMessage] = useState("Checking the CampusRide API...");

  useEffect(() => {
    function handleHistoryChange() {
      setPage(readPageFromUrl());
    }

    window.addEventListener("popstate", handleHistoryChange);
    return () => window.removeEventListener("popstate", handleHistoryChange);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function checkApi() {
      try {
        const response = await fetch("/api/health", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`The API responded with status ${response.status}.`);
        }

        const result = await response.json();
        setApiState(
          result.database === "connected" ? "connected" : "degraded",
        );
        setApiMessage(result.message);
      } catch (error) {
        if (error.name === "AbortError") {
          return;
        }

        setApiState("error");
        setApiMessage(
          "The API is unavailable. Start the backend on port 5001 to reconnect.",
        );
      }
    }

    checkApi();
    return () => controller.abort();
  }, []);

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
    window.sessionStorage.setItem("campusride-role", role);
    setSelectedRole(role);
    navigate("login");
  }

  function completeDemoLogin(userEmail) {
    setEmail(userEmail);
    navigate("dashboard");
  }

  function logout() {
    window.sessionStorage.removeItem("campusride-role");
    setSelectedRole("");
    setEmail("");
    navigate("welcome");
  }

  function scrollToSection(sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      {page !== "dashboard" && (
        <Navbar
          currentPage={page}
          onNavigate={navigate}
          onScrollTo={scrollToSection}
        />
      )}
      <main>
        {page === "welcome" && (
          <Welcome
            apiState={apiState}
            apiMessage={apiMessage}
            onGetStarted={() => navigate("roles")}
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
            onLogin={completeDemoLogin}
          />
        )}
        {page === "dashboard" && (
          <Dashboard
            role={selectedRole}
            email={email}
            onLogout={logout}
          />
        )}
      </main>
      {page !== "dashboard" && <Footer />}
    </>
  );
}

export default App;
