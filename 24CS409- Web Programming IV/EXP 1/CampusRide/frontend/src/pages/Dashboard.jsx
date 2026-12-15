import { useEffect, useState } from "react";
import "./Dashboard.css";

const notifications = [
  {
    title: "Morning service is operating",
    detail: "All sample campus routes are listed for today.",
    time: "Today · 07:30 AM",
    type: "notice-blue",
  },
  {
    title: "Check your pickup point",
    detail: "Arrive a few minutes before the scheduled departure.",
    time: "Travel reminder",
    type: "notice-gold",
  },
];

const roleDetails = {
  Student: {
    greeting: "Your campus commute, at a glance.",
    focus: "Next student pickup",
  },
  Faculty: {
    greeting: "Your faculty transport overview.",
    focus: "Next faculty pickup",
  },
  Driver: {
    greeting: "Your assigned route for today.",
    focus: "Assigned bus",
  },
  Admin: {
    greeting: "Campus transport service overview.",
    focus: "Active campus routes",
  },
};

const sections = [
  ["overview", "Overview"],
  ["schedule", "Bus schedule"],
  ["notifications", "Notifications"],
  ["profile", "Profile"],
];

function Dashboard({ role, email, onLogout }) {
  const [activeSection, setActiveSection] = useState("overview");
  const [busSchedule, setBusSchedule] = useState([]);
  const [busState, setBusState] = useState("loading");
  const [busError, setBusError] = useState("");
  const details = roleDetails[role] || roleDetails.Student;
  const firstName = email ? email.split("@")[0] : role.toLowerCase();
  const nextBus = busSchedule[0];

  useEffect(() => {
    const controller = new AbortController();

    async function loadBusSchedule() {
      try {
        const response = await fetch("/api/buses", {
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Could not load bus information.");
        }

        if (!Array.isArray(result)) {
          throw new Error("The bus API returned an unexpected response.");
        }

        setBusSchedule(result);
        setBusState("ready");
      } catch (error) {
        if (error.name === "AbortError") {
          return;
        }

        setBusError(error.message);
        setBusState("error");
      }
    }

    loadBusSchedule();
    return () => controller.abort();
  }, []);

  function renderOverview() {
    return (
      <>
        <div className="dashboard-welcome">
          <div>
            <span className="dashboard-eyebrow">YOUR TRANSPORT DESK</span>
            <h1>Good morning, {firstName}.</h1>
            <p>{details.greeting}</p>
          </div>
          <div className="today-chip">
            <span className="today-chip-dot" />
            Today&apos;s schedule
          </div>
        </div>

        <div className="dashboard-metrics">
          <article className="metric-card metric-primary">
            <span className="metric-label">{details.focus}</span>
            <strong>
              {busState === "loading"
                ? "Loading"
                : role === "Driver"
                  ? nextBus?.busNumber || "—"
                  : nextBus?.arrivalTime || "—"}
            </strong>
            <span className="metric-note">
              {nextBus
                ? `Bus ${nextBus.busNumber} · ${nextBus.route}`
                : busState === "error"
                  ? "Bus data could not be loaded"
                  : "No bus is currently listed"}
            </span>
          </article>
          <article className="metric-card">
            <span className="metric-label">Route status</span>
            <strong className="metric-status">
              {nextBus ? (
                <StatusLabel status={nextBus.status} />
              ) : (
                "—"
              )}
            </strong>
            <span className="metric-note">Status from the bus schedule</span>
          </article>
          <article className="metric-card">
            <span className="metric-label">Buses in schedule</span>
            <strong>{busState === "ready" ? String(busSchedule.length).padStart(2, "0") : "—"}</strong>
            <span className="metric-note">Information stored in MongoDB</span>
          </article>
        </div>

        <div className="dashboard-content-grid">
          <section className="dashboard-panel schedule-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">PLAN YOUR JOURNEY</span>
                <h2>Upcoming buses</h2>
              </div>
              <button
                className="panel-link"
                type="button"
                onClick={() => setActiveSection("schedule")}
              >
                Full schedule <span aria-hidden="true">→</span>
              </button>
            </div>
            <div className="bus-list">
              {busState === "loading" && (
                <p className="bus-message">Loading bus data from MongoDB...</p>
              )}
              {busState === "error" && (
                <p className="bus-message bus-message-error" role="alert">
                  {busError}
                </p>
              )}
              {busState === "ready" && busSchedule.length === 0 && (
                <p className="bus-message">
                  No buses are saved yet. Add one using the bus API.
                </p>
              )}
              {busState === "ready" &&
                busSchedule.slice(0, 2).map((bus) => (
                  <BusRow bus={bus} key={bus._id} />
                ))}
            </div>
          </section>

          <section className="dashboard-panel notifications-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">CAMPUS UPDATES</span>
                <h2>Notifications</h2>
              </div>
              <span className="notification-count">2</span>
            </div>
            <div className="notification-list">
              {notifications.map((notice) => (
                <Notification notice={notice} key={notice.title} />
              ))}
            </div>
          </section>
        </div>
        <p className="sample-data-note">
          Bus details are loaded from MongoDB through the CampusRide Express API.
          Notifications shown here are sample messages.
        </p>
      </>
    );
  }

  function renderSchedule() {
    return (
      <section className="dashboard-panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="dashboard-eyebrow">TODAY&apos;S ROUTES</span>
            <h2>Bus schedule</h2>
          </div>
          <span className="sample-tag">MongoDB data</span>
        </div>
        <BusScheduleTable
          busSchedule={busSchedule}
          busState={busState}
          busError={busError}
        />
      </section>
    );
  }

  function renderNotifications() {
    return (
      <section className="dashboard-panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="dashboard-eyebrow">STAY IN THE LOOP</span>
            <h2>Notifications</h2>
          </div>
          <span className="notification-count">2</span>
        </div>
        <div className="notification-list notification-list-expanded">
          {notifications.map((notice) => (
            <Notification notice={notice} key={notice.title} />
          ))}
        </div>
      </section>
    );
  }

  function renderProfile() {
    return (
      <section className="dashboard-panel profile-panel">
        <div className="panel-heading">
          <div>
            <span className="dashboard-eyebrow">ACCOUNT DETAILS</span>
            <h2>Profile</h2>
          </div>
        </div>
        <div className="profile-details">
          <span className="profile-avatar">
            {role.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{firstName}</strong>
            <span>{email || "Demo account"}</span>
          </div>
        </div>
        <dl className="profile-meta">
          <div>
            <dt>Campus role</dt>
            <dd>{role}</dd>
          </div>
          <div>
            <dt>Sign-in method</dt>
            <dd>Frontend demonstration</dd>
          </div>
        </dl>
        <p className="profile-disclaimer">
          This is a demonstration profile. No authentication or personal data
          is stored on the backend.
        </p>
      </section>
    );
  }

  const sectionViews = {
    overview: renderOverview,
    schedule: renderSchedule,
    notifications: renderNotifications,
    profile: renderProfile,
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <button
          className="dashboard-brand"
          type="button"
          onClick={() => setActiveSection("overview")}
        >
          <span className="brand-mark" aria-hidden="true">
            CR
          </span>
          <span>CampusRide</span>
        </button>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {sections.map(([key, label]) => (
            <button
              className={`sidebar-link ${activeSection === key ? "active" : ""}`}
              type="button"
              key={key}
              onClick={() => setActiveSection(key)}
              aria-current={activeSection === key ? "page" : undefined}
            >
              <span className={`sidebar-icon sidebar-icon-${key}`} aria-hidden="true">
                {label.slice(0, 1)}
              </span>
              {label}
              {key === "notifications" && (
                <span className="sidebar-count">2</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-account">
            <span className="profile-avatar profile-avatar-small">
              {role.slice(0, 1).toUpperCase()}
            </span>
            <span>
              <strong>{firstName}</strong>
              <small>{role}</small>
            </span>
          </div>
          <button className="logout-button" type="button" onClick={onLogout}>
            <span aria-hidden="true">↪</span> Log out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <span className="dashboard-topbar-label">CAMPUS TRANSPORT</span>
            <span className="dashboard-role-pill">{role} view</span>
          </div>
          <span className="dashboard-date">Experiment 1 · Demo</span>
        </header>
        <div className="dashboard-content">{sectionViews[activeSection]()}</div>
      </div>
    </div>
  );
}

function BusRow({ bus }) {
  return (
    <div className="bus-row">
      <span className="bus-row-icon">BUS</span>
      <div className="bus-row-route">
        <strong>{bus.busNumber}</strong>
        <span>{bus.route}</span>
      </div>
      <div className="bus-row-time">
        <strong>{bus.arrivalTime}</strong>
        <StatusLabel status={bus.status} />
      </div>
    </div>
  );
}

function StatusLabel({ status }) {
  const statusClass =
    status === "On time"
      ? "status-on-time"
      : status === "Approaching"
        ? "status-approaching"
        : status === "Delayed"
          ? "status-delayed"
          : "status-out-of-service";

  return (
    <span className={`status-label ${statusClass}`}>
      <span className="status-indicator" />
      {status}
    </span>
  );
}

function BusScheduleTable({ busSchedule, busState, busError }) {
  if (busState === "loading") {
    return <p className="bus-message">Loading bus data from MongoDB...</p>;
  }

  if (busState === "error") {
    return (
      <p className="bus-message bus-message-error" role="alert">
        {busError}
      </p>
    );
  }

  if (busSchedule.length === 0) {
    return (
      <p className="bus-message">
        No buses are saved yet. Add one using the bus API.
      </p>
    );
  }

  return (
    <div className="schedule-table-wrap">
      <table className="schedule-table">
        <thead>
          <tr>
            <th>Bus</th>
            <th>Route</th>
            <th>Departure</th>
            <th>Arrival</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {busSchedule.map((bus) => (
            <tr key={bus._id}>
              <td className="bus-number-cell">{bus.busNumber}</td>
              <td>{bus.route}</td>
              <td>{bus.departureTime}</td>
              <td>{bus.arrivalTime}</td>
              <td>
                <StatusLabel status={bus.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Notification({ notice }) {
  return (
    <article className="notification-item">
      <span className={`notification-mark ${notice.type}`} aria-hidden="true">
        !
      </span>
      <div>
        <strong>{notice.title}</strong>
        <p>{notice.detail}</p>
        <span className="notification-time">{notice.time}</span>
      </div>
    </article>
  );
}

export default Dashboard;
