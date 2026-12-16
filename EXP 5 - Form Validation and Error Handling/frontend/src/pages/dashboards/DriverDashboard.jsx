import { useEffect, useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import JwtAccessPanel from "../../components/JwtAccessPanel.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { apiRequest } from "../../utils/apiClient.js";
import { validateBroadcastForm } from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "trip", label: "Trip & Alerts", short: "TR" },
  { key: "passengers", label: "Passengers & Requests", short: "PA" },
  { key: "map", label: "Route Map", short: "MP" },
  { key: "schedule", label: "Bus Schedule", short: "BS" },
  { key: "profile", label: "Profile", short: "PR" },
];

function DriverDashboard({
  user,
  buses,
  notifications,
  requests,
  loading,
  error,
  onRetry,
  onReloadBuses,
  onRefreshNotifications,
  onRefreshRequests,
  onUnauthorized,
  onLogout,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [passengers, setPassengers] = useState([]);
  const [broadcast, setBroadcast] = useState({
    category: "delay",
    title: "Delay Notification",
    detail: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const assignedBus =
    selectedBus ||
    buses.find((b) => b.busNumber === user.assignedBusNumber) ||
    buses[0] ||
    null;

  useEffect(() => {
    async function loadPassengers() {
      try {
        const list = await apiRequest("/api/auth/users", {}, onUnauthorized);
        setPassengers(Array.isArray(list) ? list : []);
      } catch {
        setPassengers([]);
      }
    }
    loadPassengers();
  }, [onUnauthorized]);

  async function toggleTrip() {
    if (!assignedBus || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const nextActive = !assignedBus.tripActive;
      await apiRequest(
        `/api/buses/${assignedBus._id}/trip`,
        {
          method: "POST",
          body: JSON.stringify({
            tripActive: nextActive,
            status: nextActive ? "Approaching" : "On time",
          }),
        },
        onUnauthorized,
      );
      setFeedback({
        type: "success",
        message: nextActive
          ? `Trip started for ${assignedBus.busNumber}. Notification broadcast to riders.`
          : `Trip ended for ${assignedBus.busNumber}.`,
      });
      await Promise.all([onReloadBuses(), onRefreshNotifications()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function shareLiveLocation() {
    if (!assignedBus || submitting) {
      return;
    }
    setSubmitting(true);

    const updateCoords = async (lat, lng) => {
      try {
        await apiRequest(
          `/api/buses/${assignedBus._id}/trip`,
          {
            method: "POST",
            body: JSON.stringify({
              tripActive: true,
              currentLat: lat,
              currentLng: lng,
            }),
          },
          onUnauthorized,
        );
        setFeedback({
          type: "success",
          message: `Updated live coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)}) for Bus ${assignedBus.busNumber}.`,
        });
        await onReloadBuses();
      } catch (err) {
        setFeedback({ type: "error", message: err.message });
      } finally {
        setSubmitting(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => updateCoords(pos.coords.latitude, pos.coords.longitude),
        () =>
          updateCoords(
            (assignedBus.currentLat || 10.7795) - 0.002,
            (assignedBus.currentLng || 79.1462) + 0.002,
          ),
        { timeout: 3000 },
      );
    } else {
      await updateCoords(
        (assignedBus.currentLat || 10.7795) - 0.002,
        (assignedBus.currentLng || 79.1462) + 0.002,
      );
    }
  }

  async function handleBroadcastSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateBroadcastForm(broadcast);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback({ type: "error", message: "Please fix the alert form fields." });
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    try {
      await apiRequest(
        "/api/notifications",
        {
          method: "POST",
          body: JSON.stringify({
            ...broadcast,
            targetRole: "All",
            busNumber: assignedBus?.busNumber || "CR-08",
          }),
        },
        onUnauthorized,
      );
      setBroadcast((prev) => ({ ...prev, detail: "" }));
      setFeedback({
        type: "success",
        message: `${broadcast.title} sent to all passengers and administrators.`,
      });
      await onRefreshNotifications();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function markRequestStatus(requestId, status) {
    try {
      await apiRequest(
        `/api/requests/${requestId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
        onUnauthorized,
      );
      await onRefreshRequests();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  }

  return (
    <DashboardLayout
      role="Driver"
      userName={user.name}
      userEmail={user.email}
      sections={sections}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      unreadCount={notifications.length}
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
              <h1>Dispatch Desk · {user.name}</h1>
              <p>
                Assigned to Bus {assignedBus?.busNumber || user.assignedBusNumber} ·{" "}
                {assignedBus?.route || "Loading route"}
              </p>
            </div>
            <button
              type="button"
              className={`button ${assignedBus?.tripActive ? "button-danger" : "button-primary"}`}
              onClick={toggleTrip}
              disabled={submitting || !assignedBus}
            >
              {assignedBus?.tripActive ? "End Current Trip" : "Start Trip"}
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned bus"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus?.route || "No route"}
            />
            <MetricCard
              label="Allocated passengers"
              value={`${passengers.length} / ${assignedBus?.capacity || 45}`}
              note="Students & faculty synced from MongoDB"
            />
            <MetricCard
              label="Trip state"
              value={
                <StatusBadge status={assignedBus?.tripActive ? "Active" : "Pending"} />
              }
              note="Click Start Trip or Share Location"
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">INCOMING REQUESTS</span>
                  <h2>Pickup &amp; absence alerts</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("passengers")}
                >
                  View all →
                </button>
              </div>
              {requests.length === 0 ? (
                <EmptyState
                  title="No pending passenger alerts"
                  description="Student pickup requests and absence notices appear here."
                />
              ) : (
                <div className="notification-list">
                  {requests.slice(0, 3).map((req) => (
                    <article className="notification-item" key={req._id}>
                      <span className="notification-mark notice-info">
                        {req.userRole.slice(0, 1)}
                      </span>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {req.userName} · {req.type}
                        </strong>
                        <p>{req.message}</p>
                      </div>
                      <StatusBadge status={req.status} />
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">BROADCASTS</span>
                  <h2>Latest fleet notices</h2>
                </div>
              </div>
              <div className="notification-list">
                {notifications.slice(0, 3).map((notice) => (
                  <article className="notification-item" key={notice._id}>
                    <span className="notification-mark notice-info">!</span>
                    <div>
                      <strong>{notice.title}</strong>
                      <p>{notice.detail}</p>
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
                <span className="dashboard-eyebrow">LIVE GPS &amp; TRIP</span>
                <h2>Trip &amp; location controls</h2>
              </div>
            </div>
            <div className="trip-control-box">
              <p>
                Bus <strong>{assignedBus?.busNumber}</strong> · Status:{" "}
                <strong>{assignedBus?.tripActive ? "Active" : "Idle"}</strong>
              </p>
              <div className="trip-buttons">
                <button
                  type="button"
                  className={`button ${assignedBus?.tripActive ? "button-danger" : "button-primary"}`}
                  onClick={toggleTrip}
                  disabled={submitting || !assignedBus}
                >
                  {assignedBus?.tripActive ? "End Trip" : "Start Trip"}
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={shareLiveLocation}
                  disabled={submitting || !assignedBus}
                >
                  Share Current GPS Location
                </button>
              </div>
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">VALIDATED BROADCAST</span>
                <h2>Notify delay, route change, or breakdown</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleBroadcastSubmit} noValidate>
              <label htmlFor="driverCategory">Alert type</label>
              <select
                id="driverCategory"
                value={broadcast.category}
                onChange={(e) => {
                  const category = e.target.value;
                  const titles = {
                    delay: "Bus Delay Notification",
                    route_change: "Route Change Notice",
                    breakdown: "Breakdown / Emergency Alert",
                  };
                  setBroadcast({
                    ...broadcast,
                    category,
                    title: titles[category] || "Driver Notice",
                  });
                }}
              >
                <option value="delay">Delay Notification</option>
                <option value="route_change">Route Change Notice</option>
                <option value="breakdown">Breakdown / Emergency Report</option>
              </select>

              <label htmlFor="driverTitle">Alert title</label>
              <input
                id="driverTitle"
                type="text"
                className={fieldErrors.title ? "input-invalid" : ""}
                value={broadcast.title}
                onChange={(e) => {
                  setBroadcast({ ...broadcast, title: e.target.value });
                  setFieldErrors({ ...fieldErrors, title: undefined });
                }}
              />
              {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}

              <label htmlFor="driverDetail">Message to passengers &amp; admin</label>
              <textarea
                id="driverDetail"
                rows="3"
                className={fieldErrors.detail ? "input-invalid" : ""}
                placeholder="Describe delay minutes, detour stop, or breakdown details..."
                value={broadcast.detail}
                onChange={(e) => {
                  setBroadcast({ ...broadcast, detail: e.target.value });
                  setFieldErrors({ ...fieldErrors, detail: undefined });
                }}
              />
              {fieldErrors.detail && (
                <span className="field-error">{fieldErrors.detail}</span>
              )}

              <button type="submit" className="button button-primary" disabled={submitting}>
                {submitting ? "Broadcasting..." : "Send Alert"}
              </button>
            </form>
          </section>
        </div>
      )}

      {activeSection === "passengers" && (
        <div className="schedule-stack">
          <section className="dashboard-panel full-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">ALLOCATED PASSENGERS</span>
                <h2>Students &amp; faculty on {assignedBus?.busNumber || "CR-08"}</h2>
              </div>
            </div>
            <div className="schedule-table-wrap">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Boarding Stop</th>
                  </tr>
                </thead>
                <tbody>
                  {passengers.map((p) => (
                    <tr key={p.id}>
                      <td className="bus-number-cell">{p.name}</td>
                      <td>{p.email}</td>
                      <td>{p.role}</td>
                      <td>{p.primaryStop}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dashboard-panel full-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">PASSENGER REQUESTS</span>
                <h2>Pickup &amp; absence notifications</h2>
              </div>
            </div>
            <div className="notification-list">
              {requests.map((req) => (
                <article className="notification-item" key={req._id}>
                  <div style={{ flex: 1 }}>
                    <strong>
                      {req.userName} · {req.type} ({req.stopName || "N/A"})
                    </strong>
                    <p>{req.message}</p>
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="details-btn"
                        onClick={() => markRequestStatus(req._id, "Reviewed")}
                      >
                        Mark Reviewed
                      </button>
                      <button
                        type="button"
                        className="details-btn"
                        onClick={() => markRequestStatus(req._id, "Resolved")}
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                  <StatusBadge status={req.status} />
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeSection === "map" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">ASSIGNED ROUTE</span>
              <h2>Live route map &amp; stops</h2>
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
                <dd>{user.assignedBusNumber || "CR-08"}</dd>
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
