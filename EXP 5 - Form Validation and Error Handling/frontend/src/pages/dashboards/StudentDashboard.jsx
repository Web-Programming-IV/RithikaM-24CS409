import { useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import JwtAccessPanel from "../../components/JwtAccessPanel.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { apiRequest } from "../../utils/apiClient.js";
import { validateCommuteRequestForm } from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "map", label: "Live Map & Stops", short: "MP" },
  { key: "schedule", label: "Bus Schedule", short: "BS" },
  { key: "actions", label: "Commute Actions", short: "CA" },
  { key: "notifications", label: "Notifications", short: "NT" },
  { key: "profile", label: "Profile", short: "PR" },
];

function StudentDashboard({
  user,
  buses,
  notifications,
  requests,
  loading,
  error,
  onRetry,
  onRefreshRequests,
  onUnauthorized,
  onLogout,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [formValues, setFormValues] = useState({
    type: "Pickup Request",
    stopName: user.primaryStop || "University Avenue",
    advisorEmail: user.advisorEmail || "advisor.cse@campusride.edu",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const assignedBus =
    selectedBus ||
    buses.find((b) => b.busNumber === user.assignedBusNumber) ||
    buses[0] ||
    null;

  const stops = assignedBus?.stops || [];

  async function handleCommuteSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateCommuteRequestForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback({
        type: "error",
        message: "Please fix the highlighted request form fields.",
      });
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback({ type: "", message: "" });

    try {
      await apiRequest(
        "/api/requests",
        {
          method: "POST",
          body: JSON.stringify({
            ...formValues,
            busNumber: assignedBus?.busNumber || user.assignedBusNumber || "CR-08",
          }),
        },
        onUnauthorized,
      );
      setFormValues((prev) => ({ ...prev, message: "" }));
      setFeedback({
        type: "success",
        message: `${formValues.type} saved to MongoDB and routed to CampusRide staff.`,
      });
      await onRefreshRequests();
    } catch (submitError) {
      setFeedback({ type: "error", message: submitError.message });
      if (submitError.fieldErrors) {
        setFieldErrors(submitError.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout
      role="Student"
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
              <span className="dashboard-eyebrow">STUDENT TRANSPORT DESK</span>
              <h1>Welcome, {user.name}.</h1>
              <p>
                Assigned to Bus {assignedBus?.busNumber || user.assignedBusNumber} · Stop:{" "}
                {user.primaryStop || "University Avenue"}
              </p>
            </div>
            <div className="today-chip">
              <span className="today-chip-dot" />
              {assignedBus?.tripActive ? "Trip Live Now" : "Scheduled"}
            </div>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned bus"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={
                assignedBus?.replacementBusNumber
                  ? `Replacement: ${assignedBus.replacementBusNumber}`
                  : assignedBus?.route || "Loading route"
              }
            />
            <MetricCard
              label="Estimated arrival"
              value={assignedBus ? `${assignedBus.etaMinutes || 12} min` : "—"}
              note={`Next stop: ${assignedBus?.nextStop || "Main Campus"}`}
            />
            <MetricCard
              label="Live bus status"
              value={assignedBus ? <StatusBadge status={assignedBus.status} /> : "—"}
              note="Real-time MongoDB + Socket.IO status"
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">ROUTE STOPS</span>
                  <h2>Source &amp; destination sequence</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("map")}
                >
                  Open live map →
                </button>
              </div>
              {stops.length === 0 ? (
                <EmptyState
                  title="Stops pending"
                  description="Route stops will appear once your assigned bus route is configured."
                />
              ) : (
                <div className="stop-timeline">
                  {stops.map((stop, idx) => (
                    <div className="stop-item" key={stop.name}>
                      <span
                        className={`stop-dot ${idx === stops.length - 1 ? "stop-dot-end" : ""}`}
                      />
                      <div>
                        <strong>{stop.name}</strong>
                        <span>Scheduled: {stop.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">LIVE UPDATES</span>
                  <h2>Recent notifications</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("actions")}
                >
                  Submit request →
                </button>
              </div>
              {notifications.length === 0 ? (
                <EmptyState
                  title="No notifications yet"
                  description="Bus start, delay, and route change alerts will appear here."
                />
              ) : (
                <div className="notification-list">
                  {notifications.slice(0, 3).map((notice) => (
                    <article className="notification-item" key={notice._id}>
                      <span className="notification-mark notice-info">!</span>
                      <div>
                        <strong>{notice.title}</strong>
                        <p>{notice.detail}</p>
                        <span className="notification-time">
                          Bus {notice.busNumber} · {notice.createdByName}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {activeSection === "map" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading panel-heading-wrap">
            <div>
              <span className="dashboard-eyebrow">LIVE BUS LOCATION</span>
              <h2>
                {assignedBus
                  ? `Bus ${assignedBus.busNumber} · ${assignedBus.route}`
                  : "Campus Bus Tracker"}
              </h2>
            </div>
            <span className="sample-tag">
              ETA ~ {assignedBus?.etaMinutes || 12} min
            </span>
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

      {activeSection === "actions" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">VALIDATED COMMUTE FORM</span>
                <h2>Notify driver, class advisor, or admin</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleCommuteSubmit} noValidate>
              <label htmlFor="studentReqType">Request category</label>
              <select
                id="studentReqType"
                value={formValues.type}
                onChange={(e) =>
                  setFormValues({ ...formValues, type: e.target.value })
                }
              >
                <option>Pickup Request</option>
                <option>Absence / Not Travelling</option>
                <option>Class Advisor Lateness Alert</option>
                <option>Transportation Complaint</option>
              </select>

              {formValues.type === "Class Advisor Lateness Alert" ? (
                <>
                  <label htmlFor="advisorEmail">Class advisor email</label>
                  <input
                    id="advisorEmail"
                    type="email"
                    className={fieldErrors.advisorEmail ? "input-invalid" : ""}
                    value={formValues.advisorEmail}
                    onChange={(e) => {
                      setFormValues({ ...formValues, advisorEmail: e.target.value });
                      setFieldErrors({ ...fieldErrors, advisorEmail: undefined });
                    }}
                  />
                  {fieldErrors.advisorEmail && (
                    <span className="field-error">{fieldErrors.advisorEmail}</span>
                  )}
                </>
              ) : (
                <>
                  <label htmlFor="studentStop">Boarding / reference stop</label>
                  <input
                    id="studentStop"
                    type="text"
                    className={fieldErrors.stopName ? "input-invalid" : ""}
                    value={formValues.stopName}
                    onChange={(e) => {
                      setFormValues({ ...formValues, stopName: e.target.value });
                      setFieldErrors({ ...fieldErrors, stopName: undefined });
                    }}
                  />
                  {fieldErrors.stopName && (
                    <span className="field-error">{fieldErrors.stopName}</span>
                  )}
                </>
              )}

              <label htmlFor="studentMessage">Details</label>
              <textarea
                id="studentMessage"
                rows="3"
                className={fieldErrors.message ? "input-invalid" : ""}
                placeholder="Explain your pickup delay, absence, bus lateness, or complaint..."
                value={formValues.message}
                onChange={(e) => {
                  setFormValues({ ...formValues, message: e.target.value });
                  setFieldErrors({ ...fieldErrors, message: undefined });
                }}
              />
              {fieldErrors.message && (
                <span className="field-error">{fieldErrors.message}</span>
              )}

              <button
                type="submit"
                className="button button-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : `Submit ${formValues.type}`}
              </button>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">MONGODB LOG</span>
                <h2>Your submitted requests</h2>
              </div>
            </div>
            {requests.length === 0 ? (
              <EmptyState
                title="No requests yet"
                description="Submitted pickup alerts, absence notices, advisor delays, and complaints appear here."
              />
            ) : (
              <div className="notification-list">
                {requests.map((item) => (
                  <article className="notification-item" key={item._id}>
                    <span className="notification-mark notice-info">✓</span>
                    <div style={{ flex: 1 }}>
                      <strong>
                        {item.type} · Bus {item.busNumber}
                      </strong>
                      <p>{item.message}</p>
                      <span className="notification-time">
                        {item.advisorEmail
                          ? `Advisor: ${item.advisorEmail}`
                          : `Stop: ${item.stopName || "N/A"}`}
                      </span>
                    </div>
                    <StatusBadge status={item.status} />
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeSection === "notifications" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">CAMPUS UPDATES</span>
              <h2>Live bus notifications</h2>
            </div>
            <span className="notification-count">{notifications.length}</span>
          </div>
          <div className="notification-list">
            {notifications.map((notice) => (
              <article className="notification-item" key={notice._id}>
                <span className="notification-mark notice-info">!</span>
                <div>
                  <strong>{notice.title}</strong>
                  <p>{notice.detail}</p>
                  <span className="notification-time">
                    Bus {notice.busNumber} · {notice.createdByName}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeSection === "profile" && (
        <>
          <section className="dashboard-panel profile-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">STUDENT ACCOUNT</span>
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
                <dd>Student</dd>
              </div>
              <div>
                <dt>Department</dt>
                <dd>{user.department || "CSE"}</dd>
              </div>
              <div>
                <dt>Assigned bus</dt>
                <dd>{user.assignedBusNumber || "CR-08"}</dd>
              </div>
              <div>
                <dt>Primary stop</dt>
                <dd>{user.primaryStop || "University Avenue"}</dd>
              </div>
            </dl>
          </section>
          <JwtAccessPanel user={user} onUnauthorized={onUnauthorized} />
        </>
      )}
    </DashboardLayout>
  );
}

export default StudentDashboard;
