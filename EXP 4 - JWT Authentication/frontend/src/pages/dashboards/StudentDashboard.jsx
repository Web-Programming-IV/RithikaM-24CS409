import { useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import JwtAccessPanel from "../../components/JwtAccessPanel.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import {
  defaultRouteMeta,
  sampleBusRoutes,
  sampleRoleNotifications,
} from "../../data/campusSampleData.js";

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
  loading,
  error,
  onRetry,
  onUnauthorized,
  onLogout,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [notices] = useState(sampleRoleNotifications.Student);
  const [submissions, setSubmissions] = useState([
    {
      id: "sub-1",
      type: "Pickup Request",
      detail: "University Avenue stop · Morning 07:58 AM",
      status: "Pending",
    },
  ]);
  const [actionType, setActionType] = useState("Pickup Request");
  const [stopName, setStopName] = useState("University Avenue");
  const [advisorEmail, setAdvisorEmail] = useState("advisor.cse@college.edu");
  const [actionNote, setActionNote] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const assignedBus = selectedBus || buses[0] || null;
  const routeMeta =
    sampleBusRoutes[assignedBus?.busNumber] || defaultRouteMeta;

  function handleCommuteSubmit(event) {
    event.preventDefault();
    const detailText =
      actionType === "Class Advisor Lateness Alert"
        ? `Sent to ${advisorEmail}: ${actionNote || `Bus ${assignedBus?.busNumber || "CR-08"} delayed`}`
        : `${stopName} · ${actionNote || "Submitted by student"}`;

    setSubmissions((prev) => [
      {
        id: `sub-${Date.now()}`,
        type: actionType,
        detail: detailText,
        status: "Pending",
      },
      ...prev,
    ]);
    setActionNote("");
    setFeedback({
      type: "success",
      message: `${actionType} recorded in the Student Portal preview.`,
    });
  }

  return (
    <DashboardLayout
      role="Student"
      userName={user.name}
      userEmail={user.email}
      sections={sections}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      unreadCount={notices.length}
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
              <p>Track your assigned campus bus, stops, arrival estimate, and commuter updates.</p>
            </div>
            <div className="today-chip">
              <span className="today-chip-dot" />
              Morning Commute
            </div>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned bus"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus ? assignedBus.route : "No bus loaded"}
            />
            <MetricCard
              label="Estimated arrival"
              value={assignedBus ? `${routeMeta.etaMinutes} min` : "—"}
              note={assignedBus ? `Next stop: ${assignedBus.nextStop}` : "Waiting for schedule"}
            />
            <MetricCard
              label="Current status"
              value={assignedBus ? <StatusBadge status={assignedBus.status} /> : "—"}
              note="Synced with CampusRide Bus API"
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
              <div className="stop-timeline">
                {routeMeta.stops.map((stop, idx) => (
                  <div className="stop-item" key={stop.name}>
                    <span className={`stop-dot ${idx === routeMeta.stops.length - 1 ? "stop-dot-end" : ""}`} />
                    <div>
                      <strong>{stop.name}</strong>
                      <span>Scheduled: {stop.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">QUICK ACTIONS</span>
                  <h2>Commuter requests</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("actions")}
                >
                  Submit request →
                </button>
              </div>
              <div className="notification-list">
                {notices.map((notice) => (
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

      {activeSection === "map" && (
        <div className="schedule-stack">
          <section className="dashboard-panel full-panel">
            <div className="panel-heading panel-heading-wrap">
              <div>
                <span className="dashboard-eyebrow">LIVE ROUTE TRACKING</span>
                <h2>
                  {assignedBus
                    ? `Bus ${assignedBus.busNumber} · ${assignedBus.route}`
                    : "Campus Route Map"}
                </h2>
              </div>
              <span className="sample-tag">Leaflet + OpenStreetMap</span>
            </div>
            <BusMap selectedBus={assignedBus} />
          </section>
          <section className="dashboard-panel full-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">STOPS &amp; ETA</span>
                <h2>Assigned route stops</h2>
              </div>
              <span className="sample-tag">ETA ~ {routeMeta.etaMinutes} mins</span>
            </div>
            <div className="stop-timeline">
              {routeMeta.stops.map((stop) => (
                <div className="stop-item" key={stop.name}>
                  <span className="stop-dot" />
                  <div>
                    <strong>{stop.name}</strong>
                    <span>Arrival: {stop.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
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
                <span className="dashboard-eyebrow">STUDENT REQUESTS</span>
                <h2>Notify driver, advisor, or transport office</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleCommuteSubmit}>
              <label htmlFor="studentActionType">Request type</label>
              <select
                id="studentActionType"
                value={actionType}
                onChange={(event) => setActionType(event.target.value)}
              >
                <option>Pickup Request</option>
                <option>Absence / Not Travelling</option>
                <option>Class Advisor Lateness Alert</option>
                <option>Transportation Complaint</option>
              </select>

              {actionType === "Class Advisor Lateness Alert" ? (
                <>
                  <label htmlFor="advisorEmail">Class advisor email</label>
                  <input
                    id="advisorEmail"
                    type="email"
                    value={advisorEmail}
                    onChange={(event) => setAdvisorEmail(event.target.value)}
                    required
                  />
                </>
              ) : (
                <>
                  <label htmlFor="studentStop">Boarding / reference stop</label>
                  <input
                    id="studentStop"
                    type="text"
                    value={stopName}
                    onChange={(event) => setStopName(event.target.value)}
                    required
                  />
                </>
              )}

              <label htmlFor="studentActionNote">Details</label>
              <textarea
                id="studentActionNote"
                rows="3"
                placeholder="Describe pickup delay, absence date, lateness reason, or complaint..."
                value={actionNote}
                onChange={(event) => setActionNote(event.target.value)}
              />

              <button type="submit" className="button button-primary">
                Send {actionType}
              </button>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">RECENT SUBMISSIONS</span>
                <h2>Your activity log</h2>
              </div>
              <span className="sample-tag">UI Preview</span>
            </div>
            {submissions.length === 0 ? (
              <EmptyState
                title="No requests submitted"
                description="Use the form to notify your driver, inform your class advisor, or file a complaint."
              />
            ) : (
              <div className="notification-list">
                {submissions.map((item) => (
                  <article className="notification-item" key={item.id}>
                    <span className="notification-mark notice-info">✓</span>
                    <div style={{ flex: 1 }}>
                      <strong>{item.type}</strong>
                      <p>{item.detail}</p>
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
              <span className="dashboard-eyebrow">TRANSPORT ALERTS</span>
              <h2>Student notifications</h2>
            </div>
            <span className="notification-count">{notices.length}</span>
          </div>
          <div className="notification-list notification-list-expanded">
            {notices.map((notice) => (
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
                <dt>Assigned bus</dt>
                <dd>{assignedBus?.busNumber || "CR-08"}</dd>
              </div>
              <div>
                <dt>Primary stop</dt>
                <dd>{stopName}</dd>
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
