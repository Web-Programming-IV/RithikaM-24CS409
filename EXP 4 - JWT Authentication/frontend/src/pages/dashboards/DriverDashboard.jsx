import { useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import JwtAccessPanel from "../../components/JwtAccessPanel.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import {
  defaultRouteMeta,
  sampleBusRoutes,
  samplePassengers,
  sampleRoleNotifications,
} from "../../data/campusSampleData.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "trip", label: "Trip & Alerts", short: "TR" },
  { key: "passengers", label: "Passengers", short: "PA" },
  { key: "map", label: "Route Map", short: "MP" },
  { key: "schedule", label: "Bus Schedule", short: "BS" },
  { key: "profile", label: "Profile", short: "PR" },
];

function DriverDashboard({ user, buses, loading, error, onRetry, onUnauthorized, onLogout }) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [tripActive, setTripActive] = useState(false);
  const [sharingGps, setSharingGps] = useState(false);
  const [alertType, setAlertType] = useState("Delay Notification");
  const [alertMessage, setAlertMessage] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [driverAlerts, setDriverAlerts] = useState(sampleRoleNotifications.Driver);

  const assignedBus = selectedBus || buses[0] || null;
  const routeMeta = sampleBusRoutes[assignedBus?.busNumber] || defaultRouteMeta;

  function toggleTrip() {
    const next = !tripActive;
    setTripActive(next);
    setSharingGps(next);
    setFeedback({
      type: "success",
      message: next
        ? `Trip started for ${assignedBus?.busNumber || "CR-08"}. Location sharing enabled.`
        : `Trip ended for ${assignedBus?.busNumber || "CR-08"}.`,
    });
  }

  function handleBroadcast(event) {
    event.preventDefault();
    const msg = alertMessage.trim() || `${alertType} issued for ${assignedBus?.busNumber || "CR-08"}.`;
    setDriverAlerts((prev) => [
      {
        id: `da-${Date.now()}`,
        title: alertType,
        detail: msg,
        time: "Just now",
        tone: alertType.includes("Breakdown") ? "warning" : "info",
      },
      ...prev,
    ]);
    setAlertMessage("");
    setFeedback({ type: "success", message: `${alertType} broadcast to passengers.` });
  }

  return (
    <DashboardLayout
      role="Driver"
      userName={user.name}
      userEmail={user.email}
      sections={sections}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      unreadCount={driverAlerts.length}
      onLogout={onLogout}
    >
      {feedback.message && (
        <div className="top-feedback">
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback({ type: "", message: "" })}
          />
        </div>
      )}

      {activeSection === "overview" && (
        <>
          <div className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">DRIVER OPERATIONS DESK</span>
              <h1>Ready for dispatch, {user.name}.</h1>
              <p>Manage trip start/end, passenger boarding status, and passenger notifications.</p>
            </div>
            <button
              type="button"
              className={`button ${tripActive ? "button-danger" : "button-primary"}`}
              onClick={toggleTrip}
            >
              {tripActive ? "End Current Trip" : "Start Trip"}
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned bus"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus?.route || "No route assigned"}
            />
            <MetricCard
              label="Allocated passengers"
              value={`${samplePassengers.filter((p) => p.status !== "Absent").length} / ${routeMeta.capacity}`}
              note="1 student marked absent today"
            />
            <MetricCard
              label="Trip & GPS state"
              value={<StatusBadge status={tripActive ? "Active" : "Pending"} />}
              note={sharingGps ? "Sharing live coordinates" : "Start trip to share GPS"}
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">PASSENGER REQUESTS</span>
                  <h2>Pickup &amp; absence summary</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("passengers")}
                >
                  Full roster →
                </button>
              </div>
              <div className="notification-list">
                {samplePassengers.slice(0, 3).map((passenger) => (
                  <article className="notification-item" key={passenger.id}>
                    <span className="notification-mark notice-info">
                      {passenger.role.slice(0, 1)}
                    </span>
                    <div style={{ flex: 1 }}>
                      <strong>
                        {passenger.name} ({passenger.role})
                      </strong>
                      <p>Stop: {passenger.stop}</p>
                    </div>
                    <StatusBadge status={passenger.status} />
                  </article>
                ))}
              </div>
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">DRIVER ALERTS</span>
                  <h2>Recent broadcasts</h2>
                </div>
              </div>
              <div className="notification-list">
                {driverAlerts.slice(0, 3).map((notice) => (
                  <article className="notification-item" key={notice.id}>
                    <span className={`notification-mark notice-${notice.tone}`}>!</span>
                    <div>
                      <strong>{notice.title}</strong>
                      <p>{notice.detail}</p>
                      <span className="notification-time">{notice.time}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {activeSection === "trip" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">TRIP CONTROL</span>
                <h2>Live trip &amp; location sharing</h2>
              </div>
            </div>
            <div className="trip-control-box">
              <p>
                Bus <strong>{assignedBus?.busNumber || "CR-08"}</strong> —{" "}
                {assignedBus?.route || "City Centre — Main Campus"}
              </p>
              <div className="trip-buttons">
                <button
                  type="button"
                  className={`button ${tripActive ? "button-danger" : "button-primary"}`}
                  onClick={toggleTrip}
                >
                  {tripActive ? "End Trip" : "Start Trip"}
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setSharingGps((v) => !v)}
                >
                  {sharingGps ? "Pause GPS Sharing" : "Share Current Location"}
                </button>
              </div>
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">BROADCAST ALERT</span>
                <h2>Notify passengers &amp; admin</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleBroadcast}>
              <label htmlFor="driverAlertType">Alert category</label>
              <select
                id="driverAlertType"
                value={alertType}
                onChange={(event) => setAlertType(event.target.value)}
              >
                <option>Delay Notification</option>
                <option>Route Change Notice</option>
                <option>Breakdown / Emergency Report</option>
              </select>

              <label htmlFor="driverAlertMsg">Message</label>
              <textarea
                id="driverAlertMsg"
                rows="3"
                placeholder="e.g. Delayed by 10 mins near Railway Junction due to traffic..."
                value={alertMessage}
                onChange={(event) => setAlertMessage(event.target.value)}
              />

              <button type="submit" className="button button-primary">
                Send Alert
              </button>
            </form>
          </section>
        </div>
      )}

      {activeSection === "passengers" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">PASSENGER ROSTER</span>
              <h2>Allocated students &amp; faculty</h2>
            </div>
            <span className="sample-tag">Sample passenger roster</span>
          </div>
          <div className="schedule-table-wrap">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Passenger</th>
                  <th>Role</th>
                  <th>Boarding Stop</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {samplePassengers.map((p) => (
                  <tr key={p.id}>
                    <td className="bus-number-cell">{p.id}</td>
                    <td>{p.name}</td>
                    <td>{p.role}</td>
                    <td>{p.stop}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeSection === "map" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">ASSIGNED CORRIDOR</span>
              <h2>Route map &amp; stops</h2>
            </div>
          </div>
          <BusMap selectedBus={assignedBus} />
        </section>
      )}

      {activeSection === "schedule" && (
        <BusSchedulePanel
          buses={buses}
          loading={loading}
          error={error}
          selectedBusId={assignedBus?._id}
          onSelectBus={setSelectedBus}
          onRetry={onRetry}
        />
      )}

      {activeSection === "profile" && (
        <>
          <section className="dashboard-panel profile-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">DRIVER ACCOUNT</span>
                <h2>Profile details</h2>
              </div>
            </div>
            <div className="profile-details">
              <span className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>
            </div>
            <dl className="profile-meta">
              <div>
                <dt>Role</dt>
                <dd>Driver</dd>
              </div>
              <div>
                <dt>Assigned bus</dt>
                <dd>{assignedBus?.busNumber || "CR-08"}</dd>
              </div>
            </dl>
          </section>
          <JwtAccessPanel user={user} onUnauthorized={onUnauthorized} />
        </>
      )}
    </DashboardLayout>
  );
}

export default DriverDashboard;
