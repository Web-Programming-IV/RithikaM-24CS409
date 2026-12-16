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
  { key: "messages", label: "Messages & Issues", short: "MS" },
  { key: "notifications", label: "Notifications", short: "NT" },
  { key: "profile", label: "Profile", short: "PR" },
];

function FacultyDashboard({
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
    type: "Faculty Message",
    stopName: user.primaryStop || "Medical College Junction",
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

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateCommuteRequestForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback({ type: "error", message: "Please fix the highlighted fields." });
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
        message: `${formValues.type} saved and forwarded to Transport Admin.`,
      });
      await onRefreshRequests();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout
      role="Faculty"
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
              <span className="dashboard-eyebrow">FACULTY TRANSPORT DESK</span>
              <h1>Good morning, {user.name}.</h1>
              <p>Track faculty shuttle status, route stops, and campus transport messages.</p>
            </div>
            <div className="today-chip">
              <span className="today-chip-dot" />
              Faculty Shuttle
            </div>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned shuttle"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus?.route || "Loading route"}
            />
            <MetricCard
              label="Campus arrival"
              value={assignedBus?.arrivalTime || "—"}
              note={`Next stop: ${assignedBus?.nextStop || "Main Gate"}`}
            />
            <MetricCard
              label="Shuttle status"
              value={assignedBus ? <StatusBadge status={assignedBus.status} /> : "—"}
              note={`${buses.length} active campus buses`}
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">ROUTE STOPS</span>
                  <h2>Assigned route stops</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("map")}
                >
                  Live map →
                </button>
              </div>
              <div className="stop-timeline">
                {(assignedBus?.stops || []).map((stop) => (
                  <div className="stop-item" key={stop.name}>
                    <span className="stop-dot" />
                    <div>
                      <strong>{stop.name}</strong>
                      <span>{stop.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">UPDATES</span>
                  <h2>Delay &amp; shuttle alerts</h2>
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

      {activeSection === "map" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">SHUTTLE TRACKER</span>
              <h2>Live bus location map</h2>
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

      {activeSection === "messages" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">VALIDATED FACULTY FORM</span>
                <h2>Send transport message or report issue</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor="facultyCategory">Category</label>
              <select
                id="facultyCategory"
                value={formValues.type}
                onChange={(e) => setFormValues({ ...formValues, type: e.target.value })}
              >
                <option>Faculty Message</option>
                <option>Issue Report</option>
              </select>

              <label htmlFor="facultyMessage">Details</label>
              <textarea
                id="facultyMessage"
                rows="4"
                className={fieldErrors.message ? "input-invalid" : ""}
                placeholder="Write a message or transportation issue report..."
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
                {submitting ? "Sending..." : "Submit to Transport Office"}
              </button>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">SENT LOG</span>
                <h2>Faculty messages &amp; reports</h2>
              </div>
            </div>
            {requests.length === 0 ? (
              <EmptyState
                title="No messages sent yet"
                description="Use the form to communicate with the campus transport office."
              />
            ) : (
              <div className="notification-list">
                {requests.map((item) => (
                  <article className="notification-item" key={item._id}>
                    <span className="notification-mark notice-info">✉</span>
                    <div style={{ flex: 1 }}>
                      <strong>{item.type}</strong>
                      <p>{item.message}</p>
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
              <span className="dashboard-eyebrow">ALERTS</span>
              <h2>Faculty notifications</h2>
            </div>
          </div>
          <div className="notification-list">
            {notifications.map((notice) => (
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
      )}

      {activeSection === "profile" && (
        <>
          <section className="dashboard-panel profile-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">FACULTY ACCOUNT</span>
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
                <dd>Faculty</dd>
              </div>
              <div>
                <dt>Assigned shuttle</dt>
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

export default FacultyDashboard;
