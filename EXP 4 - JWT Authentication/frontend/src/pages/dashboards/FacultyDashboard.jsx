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
  sampleRoleNotifications,
} from "../../data/campusSampleData.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "map", label: "Live Map & Stops", short: "MP" },
  { key: "schedule", label: "Bus Schedule", short: "BS" },
  { key: "messages", label: "Messages & Issues", short: "MS" },
  { key: "notifications", label: "Notifications", short: "NT" },
  { key: "profile", label: "Profile", short: "PR" },
];

function FacultyDashboard({ user, buses, loading, error, onRetry, onUnauthorized, onLogout }) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [notices] = useState(sampleRoleNotifications.Faculty);
  const [messages, setMessages] = useState([
    {
      id: "fm-1",
      category: "Transport Message",
      subject: "Academic Block morning drop-off timing",
      status: "Active",
    },
  ]);
  const [category, setCategory] = useState("Transport Message");
  const [subject, setSubject] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const assignedBus = selectedBus || buses[0] || null;
  const routeMeta = sampleBusRoutes[assignedBus?.busNumber] || defaultRouteMeta;

  function handleMessageSubmit(event) {
    event.preventDefault();
    if (!subject.trim()) {
      setFeedback({ type: "error", message: "Enter a message or issue summary before sending." });
      return;
    }
    setMessages((prev) => [
      {
        id: `fm-${Date.now()}`,
        category,
        subject: subject.trim(),
        status: "Pending",
      },
      ...prev,
    ]);
    setSubject("");
    setFeedback({ type: "success", message: `${category} sent to the transport office.` });
  }

  return (
    <DashboardLayout
      role="Faculty"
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
              <span className="dashboard-eyebrow">FACULTY TRANSPORT DESK</span>
              <h1>Good morning, {user.name}.</h1>
              <p>Review assigned faculty shuttle timings, route stops, and campus transport alerts.</p>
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
              note={assignedBus ? assignedBus.route : "Loading route"}
            />
            <MetricCard
              label="Arrival at campus"
              value={assignedBus?.arrivalTime || "—"}
              note={`Next stop: ${assignedBus?.nextStop || "Engineering Block"}`}
            />
            <MetricCard
              label="Shuttle status"
              value={assignedBus ? <StatusBadge status={assignedBus.status} /> : "—"}
              note={`${buses.length} active routes in MongoDB`}
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">LIVE ROUTE</span>
                  <h2>Campus route stops</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("map")}
                >
                  Track on map →
                </button>
              </div>
              <div className="stop-timeline">
                {routeMeta.stops.map((stop) => (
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
                  <h2>Faculty transport notices</h2>
                </div>
                <span className="notification-count">{notices.length}</span>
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
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">SHUTTLE TRACKER</span>
              <h2>Live bus location map</h2>
            </div>
            <span className="sample-tag">Leaflet Map</span>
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
                <span className="dashboard-eyebrow">COMMUNICATION</span>
                <h2>Send message or report issue</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleMessageSubmit}>
              <label htmlFor="facultyCategory">Type</label>
              <select
                id="facultyCategory"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option>Transport Message</option>
                <option>Delay / Schedule Issue</option>
                <option>Stop Facility Report</option>
              </select>

              <label htmlFor="facultySubject">Message details</label>
              <textarea
                id="facultySubject"
                rows="4"
                placeholder="Write a transportation message or report a route issue..."
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />

              <button type="submit" className="button button-primary">
                Send to Transport Desk
              </button>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">SENT LOG</span>
                <h2>Messages &amp; reports</h2>
              </div>
            </div>
            <div className="notification-list">
              {messages.map((msg) => (
                <article className="notification-item" key={msg.id}>
                  <span className="notification-mark notice-info">✉</span>
                  <div style={{ flex: 1 }}>
                    <strong>{msg.category}</strong>
                    <p>{msg.subject}</p>
                  </div>
                  <StatusBadge status={msg.status} />
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeSection === "notifications" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">ALERTS</span>
              <h2>Delay &amp; route updates</h2>
            </div>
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

export default FacultyDashboard;
