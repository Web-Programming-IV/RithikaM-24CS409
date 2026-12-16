import { useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { samplePassengers, sampleRoleNotifications } from "../../data/campusSampleData.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "fleet", label: "Manage Buses", short: "MB" },
  { key: "schedule", label: "Full Schedule", short: "BS" },
  { key: "map", label: "Live Fleet Map", short: "MP" },
  { key: "operations", label: "Allocations & Reports", short: "AR" },
  { key: "profile", label: "Profile", short: "PR" },
];

const emptyForm = {
  busNumber: "",
  route: "",
  departureTime: "",
  arrivalTime: "",
  nextStop: "",
  status: "On time",
};

function AdminDashboard({
  user,
  buses,
  loading,
  error,
  onRetry,
  onReloadBuses,
  onLogout,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const delayedCount = buses.filter((b) => b.status === "Delayed").length;
  const activeCount = buses.filter((b) => b.status !== "Out of service").length;

  function startEdit(bus) {
    setEditingId(bus._id);
    setFormData({
      busNumber: bus.busNumber || "",
      route: bus.route || "",
      departureTime: bus.departureTime || "",
      arrivalTime: bus.arrivalTime || "",
      nextStop: bus.nextStop || "",
      status: bus.status || "On time",
    });
    setActiveSection("fleet");
  }

  function resetForm() {
    setEditingId(null);
    setFormData(emptyForm);
  }

  async function handleSaveBus(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setSubmitting(true);
    setFeedback({ type: "", message: "" });

    try {
      const endpoint = editingId ? `/api/buses/${editingId}` : "/api/buses";
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not save bus record.");
      }

      setFeedback({
        type: "success",
        message: editingId
          ? `Updated bus ${result.busNumber} in MongoDB.`
          : `Added bus ${result.busNumber} to MongoDB.`,
      });
      resetForm();
      await onReloadBuses();
    } catch (saveError) {
      setFeedback({ type: "error", message: saveError.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBus(bus) {
    if (submitting) {
      return;
    }

    setSubmitting(true);
    setFeedback({ type: "", message: "" });

    try {
      const response = await fetch(`/api/buses/${bus._id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Could not delete bus.");
      }

      setFeedback({
        type: "success",
        message: `Removed bus ${bus.busNumber} from MongoDB.`,
      });
      if (editingId === bus._id) {
        resetForm();
      }
      await onReloadBuses();
    } catch (deleteError) {
      setFeedback({ type: "error", message: deleteError.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout
      role="Admin"
      userName={user.name}
      userEmail={user.email}
      sections={sections}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      unreadCount={sampleRoleNotifications.Admin.length}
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
              <span className="dashboard-eyebrow">ADMINISTRATION DESK</span>
              <h1>Campus Fleet Control Center</h1>
              <p>Monitor college buses in MongoDB, allocate passengers, and oversee operations.</p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setActiveSection("fleet")}
            >
              + Add / Edit Bus
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Total buses (MongoDB)"
              value={loading ? "..." : String(buses.length).padStart(2, "0")}
              note={`${activeCount} active in service`}
            />
            <MetricCard
              label="Delayed routes"
              value={String(delayedCount).padStart(2, "0")}
              note="Real-time status count"
            />
            <MetricCard
              label="Allocated riders"
              value={String(samplePassengers.length).padStart(2, "0")}
              note="Sample student & faculty directory"
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">LIVE FLEET</span>
                  <h2>Registered buses</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("fleet")}
                >
                  Manage fleet →
                </button>
              </div>
              {loading ? (
                <FeedbackBanner type="loading" message="Loading fleet..." />
              ) : (
                <div className="notification-list">
                  {buses.slice(0, 4).map((bus) => (
                    <article className="notification-item" key={bus._id}>
                      <span className="notification-mark notice-info">B</span>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {bus.busNumber} · {bus.route}
                        </strong>
                        <p>
                          Departs {bus.departureTime} · Next: {bus.nextStop}
                        </p>
                      </div>
                      <StatusBadge status={bus.status} />
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">SYSTEM ALERTS</span>
                  <h2>Operational notices</h2>
                </div>
              </div>
              <div className="notification-list">
                {sampleRoleNotifications.Admin.map((notice) => (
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

      {activeSection === "fleet" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">MONGODB BUS CRUD</span>
                <h2>{editingId ? "Edit bus record" : "Register new bus"}</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleSaveBus}>
              <label htmlFor="busNumber">Bus number</label>
              <input
                id="busNumber"
                placeholder="e.g. CR-15"
                value={formData.busNumber}
                onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
                required
              />

              <label htmlFor="busRoute">Route</label>
              <input
                id="busRoute"
                placeholder="e.g. East Gate — Main Campus"
                value={formData.route}
                onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                required
              />

              <div className="form-row-two">
                <div>
                  <label htmlFor="departureTime">Departure</label>
                  <input
                    id="departureTime"
                    placeholder="07:50 AM"
                    value={formData.departureTime}
                    onChange={(e) =>
                      setFormData({ ...formData, departureTime: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label htmlFor="arrivalTime">Arrival</label>
                  <input
                    id="arrivalTime"
                    placeholder="08:25 AM"
                    value={formData.arrivalTime}
                    onChange={(e) =>
                      setFormData({ ...formData, arrivalTime: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <label htmlFor="nextStop">Next stop</label>
              <input
                id="nextStop"
                placeholder="e.g. Railway Junction"
                value={formData.nextStop}
                onChange={(e) => setFormData({ ...formData, nextStop: e.target.value })}
                required
              />

              <label htmlFor="busStatus">Status</label>
              <select
                id="busStatus"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="On time">On time</option>
                <option value="Approaching">Approaching</option>
                <option value="Delayed">Delayed</option>
                <option value="Out of service">Out of service</option>
              </select>

              <div className="trip-buttons">
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : editingId
                      ? "Update Bus"
                      : "Create Bus"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={resetForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">FLEET DIRECTORY</span>
                <h2>Edit or remove buses</h2>
              </div>
            </div>
            <div className="notification-list">
              {buses.map((bus) => (
                <article className="notification-item" key={bus._id}>
                  <div style={{ flex: 1 }}>
                    <strong>
                      {bus.busNumber} · {bus.route}
                    </strong>
                    <p>
                      {bus.departureTime} → {bus.arrivalTime} · Next: {bus.nextStop}
                    </p>
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="details-btn"
                        onClick={() => startEdit(bus)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="details-btn details-btn-danger"
                        onClick={() => handleDeleteBus(bus)}
                        disabled={submitting}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <StatusBadge status={bus.status} />
                </article>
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
          selectedBusId={selectedBus?._id}
          onSelectBus={setSelectedBus}
          onRetry={onRetry}
        />
      )}

      {activeSection === "map" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">FLEET TRACKING</span>
              <h2>Active route overview</h2>
            </div>
          </div>
          <BusMap selectedBus={selectedBus || buses[0]} />
        </section>
      )}

      {activeSection === "operations" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">ALLOCATION OVERVIEW</span>
                <h2>Assigned drivers &amp; capacity</h2>
              </div>
              <span className="sample-tag">Sample overview</span>
            </div>
            <div className="notification-list">
              <article className="notification-item">
                <div>
                  <strong>CR-08 · Driver: Karthik Raja</strong>
                  <p>36 / 48 seats allocated · Replacement standby: CR-19</p>
                </div>
                <StatusBadge status="Active" />
              </article>
              <article className="notification-item">
                <div>
                  <strong>CR-12 · Driver: Senthil Nathan</strong>
                  <p>31 / 45 seats allocated · North Park corridor</p>
                </div>
                <StatusBadge status="Active" />
              </article>
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">TRANSPORTATION REPORTS</span>
                <h2>Daily service summary</h2>
              </div>
            </div>
            <dl className="profile-meta">
              <div>
                <dt>Fleet availability</dt>
                <dd>{buses.length ? `${activeCount}/${buses.length} buses` : "—"}</dd>
              </div>
              <div>
                <dt>Average on-time rate</dt>
                <dd>
                  {buses.length
                    ? `${Math.round(((buses.length - delayedCount) / buses.length) * 100)}%`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt>Standby replacement bus</dt>
                <dd>CR-19 Ready</dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      {activeSection === "profile" && (
        <section className="dashboard-panel profile-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">ADMIN ACCOUNT</span>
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
              <dd>Admin</dd>
            </div>
            <div>
              <dt>Managed fleet</dt>
              <dd>{buses.length} MongoDB records</dd>
            </div>
          </dl>
        </section>
      )}
    </DashboardLayout>
  );
}

export default AdminDashboard;
