import { useEffect, useState } from "react";
import "./Dashboard.css";

const roleNotifications = {
  Student: [
    {
      title: "Morning service is operating",
      detail: "Check your assigned pickup stop and arrival time before departure.",
      time: "Today · 07:30 AM",
      type: "notice-blue",
    },
    {
      title: "Arrive 5 minutes early at pickup point",
      detail: "Buses depart promptly from City Centre, North Park, and Lake Road.",
      time: "Student reminder",
      type: "notice-gold",
    },
  ],
  Faculty: [
    {
      title: "Faculty shuttle schedule synced",
      detail: "Live bus details loaded from the CampusRide MongoDB database.",
      time: "Today · 07:30 AM",
      type: "notice-blue",
    },
    {
      title: "Main Campus arrival window",
      detail: "Morning buses arrive between 08:15 AM and 08:48 AM at Main Gate.",
      time: "Faculty notice",
      type: "notice-gold",
    },
  ],
  Driver: [
    {
      title: "Pre-trip schedule verification",
      detail: "Review your assigned route, departure time, and next stop details.",
      time: "Today · 07:15 AM",
      type: "notice-blue",
    },
    {
      title: "Stop clearance reminder",
      detail: "Confirm campus main gate entry clearance before starting the trip.",
      time: "Driver brief",
      type: "notice-gold",
    },
  ],
  Admin: [
    {
      title: "MongoDB fleet schedule active",
      detail: "All registered CampusRide buses are retrieved from Express REST API.",
      time: "System status",
      type: "notice-blue",
    },
    {
      title: "Daily fleet dispatch check",
      detail: "Monitor bus departure, arrival, and next stop statuses across routes.",
      time: "Admin notice",
      type: "notice-gold",
    },
  ],
};

const roleDetails = {
  Student: {
    greeting: "Your campus commute, at a glance.",
    focus: "Next student pickup",
    eyebrow: "STUDENT TRANSPORT DESK",
  },
  Faculty: {
    greeting: "Your faculty transport overview.",
    focus: "Next faculty pickup",
    eyebrow: "FACULTY TRANSPORT DESK",
  },
  Driver: {
    greeting: "Your assigned route for today.",
    focus: "Assigned bus",
    eyebrow: "DRIVER OPERATIONS DESK",
  },
  Admin: {
    greeting: "Campus transport service overview.",
    focus: "Active fleet routes",
    eyebrow: "ADMINISTRATION DESK",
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
  const [selectedBus, setSelectedBus] = useState(null);
  const [busState, setBusState] = useState("loading");
  const [busError, setBusError] = useState("");
  const details = roleDetails[role] || roleDetails.Student;
  const notifications = roleNotifications[role] || roleNotifications.Student;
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
        setSelectedBus((current) => current || result[0] || null);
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
            <span className="dashboard-eyebrow">{details.eyebrow}</span>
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
                busSchedule.slice(0, 3).map((bus) => (
                  <BusRow
                    bus={bus}
                    key={bus._id}
                    isSelected={selectedBus?._id === bus._id}
                    onSelect={() => {
                      setSelectedBus(bus);
                      setActiveSection("schedule");
                    }}
                  />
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
    const activeBus = selectedBus || busSchedule[0];

    return (
      <div className="schedule-stack">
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
            selectedBusId={activeBus?._id}
            onSelectBus={setSelectedBus}
          />
        </section>

        {busState === "ready" && activeBus && (
          <section className="dashboard-panel full-panel bus-details-card">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">SELECTED BUS DETAILS</span>
                <h2>
                  {activeBus.busNumber} · {activeBus.route}
                </h2>
              </div>
              <StatusLabel status={activeBus.status} />
            </div>
            <div className="bus-details-grid">
              <div>
                <span>Bus number</span>
                <strong>{activeBus.busNumber}</strong>
              </div>
              <div>
                <span>Assigned route</span>
                <strong>{activeBus.route}</strong>
              </div>
              <div>
                <span>Departure time</span>
                <strong>{activeBus.departureTime}</strong>
              </div>
              <div>
                <span>Arrival time</span>
                <strong>{activeBus.arrivalTime}</strong>
              </div>
              <div>
                <span>Next stop</span>
                <strong>{activeBus.nextStop}</strong>
              </div>
              <div>
                <span>Database ID</span>
                <strong className="mono-id">{activeBus._id}</strong>
              </div>
            </div>
          </section>
        )}
      </div>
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

function BusRow({ bus, isSelected, onSelect }) {
  return (
    <button
      type="button"
      className={`bus-row bus-row-button ${isSelected ? "bus-row-selected" : ""}`}
      onClick={onSelect}
    >
      <span className="bus-row-icon">BUS</span>
      <div className="bus-row-route">
        <strong>{bus.busNumber}</strong>
        <span>
          {bus.route} · Next: {bus.nextStop}
        </span>
      </div>
      <div className="bus-row-time">
        <strong>{bus.arrivalTime}</strong>
        <StatusLabel status={bus.status} />
      </div>
    </button>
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

function BusScheduleTable({
  busSchedule,
  busState,
  busError,
  selectedBusId,
  onSelectBus,
}) {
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
            <th>Next Stop</th>
            <th>Departure</th>
            <th>Arrival</th>
            <th>Status</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {busSchedule.map((bus) => (
            <tr
              key={bus._id}
              className={selectedBusId === bus._id ? "schedule-row-selected" : ""}
            >
              <td className="bus-number-cell">{bus.busNumber}</td>
              <td>{bus.route}</td>
              <td>{bus.nextStop}</td>
              <td>{bus.departureTime}</td>
              <td>{bus.arrivalTime}</td>
              <td>
                <StatusLabel status={bus.status} />
              </td>
              <td>
                <button
                  type="button"
                  className="details-btn"
                  onClick={() => onSelectBus(bus)}
                >
                  {selectedBusId === bus._id ? "Viewing" : "Inspect"}
                </button>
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
