import { useCallback, useEffect, useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import JwtAccessPanel from "../../components/JwtAccessPanel.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { apiRequest } from "../../utils/apiClient.js";
import { validateBusForm } from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "fleet", label: "Manage Buses", short: "MB" },
  { key: "allocations", label: "Users & Allocations", short: "UA" },
  { key: "requests", label: "Complaints & Requests", short: "CR" },
  { key: "reports", label: "Reports", short: "RP" },
  { key: "schedule", label: "Full Schedule", short: "BS" },
  { key: "map", label: "Live Map", short: "MP" },
  { key: "profile", label: "Profile", short: "PR" },
];

const emptyBusForm = {
  busNumber: "",
  route: "",
  departureTime: "",
  arrivalTime: "",
  nextStop: "",
  status: "On time",
  capacity: "45",
};

function AdminDashboard({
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
  const [formData, setFormData] = useState(emptyBusForm);
  const [busErrors, setBusErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [users, setUsers] = useState([]);
  const [report, setReport] = useState(null);
  const [replacementBusId, setReplacementBusId] = useState("");
  const [replacementNumber, setReplacementNumber] = useState("CR-19");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadAdminData = useCallback(async () => {
    try {
      const [userList, summary] = await Promise.all([
        apiRequest("/api/auth/users", {}, onUnauthorized),
        apiRequest("/api/reports/summary", {}, onUnauthorized),
      ]);
      setUsers(Array.isArray(userList) ? userList : []);
      setReport(summary);
    } catch {
      // Non-blocking
    }
  }, [onUnauthorized]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, buses.length, requests.length]);

  function startEdit(bus) {
    setEditingId(bus._id);
    setBusErrors({});
    setFormData({
      busNumber: bus.busNumber || "",
      route: bus.route || "",
      departureTime: bus.departureTime || "",
      arrivalTime: bus.arrivalTime || "",
      nextStop: bus.nextStop || "",
      status: bus.status || "On time",
      capacity: String(bus.capacity || 45),
    });
    setActiveSection("fleet");
  }

  async function handleSaveBus(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateBusForm(formData);
    if (Object.keys(errors).length > 0) {
      setBusErrors(errors);
      setFeedback({ type: "error", message: "Please complete all required bus fields." });
      return;
    }

    setSubmitting(true);
    setBusErrors({});
    setFeedback({ type: "", message: "" });

    try {
      const endpoint = editingId ? `/api/buses/${editingId}` : "/api/buses";
      const method = editingId ? "PUT" : "POST";
      const saved = await apiRequest(
        endpoint,
        {
          method,
          body: JSON.stringify({
            ...formData,
            capacity: Number(formData.capacity) || 45,
          }),
        },
        onUnauthorized,
      );

      setFeedback({
        type: "success",
        message: editingId
          ? `Updated bus ${saved.busNumber} in MongoDB.`
          : `Created bus ${saved.busNumber} in MongoDB.`,
      });
      setEditingId(null);
      setFormData(emptyBusForm);
      await onReloadBuses();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBus(bus) {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/api/buses/${bus._id}`, { method: "DELETE" }, onUnauthorized);
      setFeedback({ type: "success", message: `Deleted bus ${bus.busNumber}.` });
      await onReloadBuses();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignReplacement(event) {
    event.preventDefault();
    const targetId = replacementBusId || buses[0]?._id;
    if (!targetId || !replacementNumber.trim() || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest(
        `/api/buses/${targetId}/replacement`,
        {
          method: "POST",
          body: JSON.stringify({
            replacementBusNumber: replacementNumber.trim(),
            reason: "Scheduled replacement dispatch",
          }),
        },
        onUnauthorized,
      );
      setFeedback({ type: "success", message: result.message });
      await Promise.all([onReloadBuses(), onRefreshNotifications()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAllocateUser(targetUserId, assignedBusNumber, primaryStop) {
    try {
      const res = await apiRequest(
        `/api/auth/users/${targetUserId}/allocate`,
        {
          method: "PUT",
          body: JSON.stringify({ assignedBusNumber, primaryStop }),
        },
        onUnauthorized,
      );
      setFeedback({ type: "success", message: res.message });
      await loadAdminData();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  }

  async function updateRequestStatus(id, status) {
    try {
      await apiRequest(
        `/api/requests/${id}`,
        { method: "PATCH", body: JSON.stringify({ status }) },
        onUnauthorized,
      );
      setFeedback({ type: "success", message: `Marked request as ${status}.` });
      await onRefreshRequests();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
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
              <span className="dashboard-eyebrow">ADMINISTRATION DESK</span>
              <h1>CampusRide Control Center</h1>
              <p>Manage fleet buses, routes, passenger allocations, replacement buses, and reports.</p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setActiveSection("fleet")}
            >
              + Add / Manage Buses
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Total buses (MongoDB)"
              value={loading ? "..." : String(buses.length).padStart(2, "0")}
              note={`${report?.activeTrips || 0} trips currently live`}
            />
            <MetricCard
              label="Registered accounts"
              value={String(users.length).padStart(2, "0")}
              note={`Students: ${report?.roleCounts?.Student || 0} · Faculty: ${report?.roleCounts?.Faculty || 0} · Drivers: ${report?.roleCounts?.Driver || 0}`}
            />
            <MetricCard
              label="Open requests & complaints"
              value={String(report?.openRequests ?? requests.length).padStart(2, "0")}
              note={`Advisor alerts: ${report?.advisorAlertsCount || 0}`}
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">REPLACEMENT DISPATCH</span>
                  <h2>Assign replacement bus</h2>
                </div>
              </div>
              <form className="panel-form" onSubmit={handleAssignReplacement}>
                <label htmlFor="targetBusSelect">Affected bus</label>
                <select
                  id="targetBusSelect"
                  value={replacementBusId || buses[0]?._id || ""}
                  onChange={(e) => setReplacementBusId(e.target.value)}
                >
                  {buses.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.busNumber} · {b.route}
                    </option>
                  ))}
                </select>
                <label htmlFor="repBusInput">Replacement bus number</label>
                <input
                  id="repBusInput"
                  value={replacementNumber}
                  onChange={(e) => setReplacementNumber(e.target.value)}
                  required
                />
                <button type="submit" className="button button-primary" disabled={submitting}>
                  Assign Replacement &amp; Notify Riders
                </button>
              </form>
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">LIVE NOTIFICATIONS</span>
                  <h2>Recent campus broadcasts</h2>
                </div>
              </div>
              <div className="notification-list">
                {notifications.slice(0, 3).map((n) => (
                  <article className="notification-item" key={n._id}>
                    <span className="notification-mark notice-info">!</span>
                    <div>
                      <strong>{n.title}</strong>
                      <p>{n.detail}</p>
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
                <span className="dashboard-eyebrow">VALIDATED BUS FORM</span>
                <h2>{editingId ? "Edit bus" : "Add new bus"}</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleSaveBus} noValidate>
              <label htmlFor="adminBusNum">Bus number</label>
              <input
                id="adminBusNum"
                className={busErrors.busNumber ? "input-invalid" : ""}
                placeholder="CR-15"
                value={formData.busNumber}
                onChange={(e) => {
                  setFormData({ ...formData, busNumber: e.target.value });
                  setBusErrors({ ...busErrors, busNumber: undefined });
                }}
              />
              {busErrors.busNumber && (
                <span className="field-error">{busErrors.busNumber}</span>
              )}

              <label htmlFor="adminRoute">Route</label>
              <input
                id="adminRoute"
                className={busErrors.route ? "input-invalid" : ""}
                placeholder="East Gate — Main Campus"
                value={formData.route}
                onChange={(e) => {
                  setFormData({ ...formData, route: e.target.value });
                  setBusErrors({ ...busErrors, route: undefined });
                }}
              />
              {busErrors.route && <span className="field-error">{busErrors.route}</span>}

              <div className="form-row-two">
                <div>
                  <label htmlFor="adminDep">Departure</label>
                  <input
                    id="adminDep"
                    className={busErrors.departureTime ? "input-invalid" : ""}
                    placeholder="07:50 AM"
                    value={formData.departureTime}
                    onChange={(e) => {
                      setFormData({ ...formData, departureTime: e.target.value });
                      setBusErrors({ ...busErrors, departureTime: undefined });
                    }}
                  />
                  {busErrors.departureTime && (
                    <span className="field-error">{busErrors.departureTime}</span>
                  )}
                </div>
                <div>
                  <label htmlFor="adminArr">Arrival</label>
                  <input
                    id="adminArr"
                    className={busErrors.arrivalTime ? "input-invalid" : ""}
                    placeholder="08:25 AM"
                    value={formData.arrivalTime}
                    onChange={(e) => {
                      setFormData({ ...formData, arrivalTime: e.target.value });
                      setBusErrors({ ...busErrors, arrivalTime: undefined });
                    }}
                  />
                  {busErrors.arrivalTime && (
                    <span className="field-error">{busErrors.arrivalTime}</span>
                  )}
                </div>
              </div>

              <label htmlFor="adminStop">Next stop</label>
              <input
                id="adminStop"
                className={busErrors.nextStop ? "input-invalid" : ""}
                placeholder="Main Campus Gate"
                value={formData.nextStop}
                onChange={(e) => {
                  setFormData({ ...formData, nextStop: e.target.value });
                  setBusErrors({ ...busErrors, nextStop: undefined });
                }}
              />
              {busErrors.nextStop && (
                <span className="field-error">{busErrors.nextStop}</span>
              )}

              <div className="form-row-two">
                <div>
                  <label htmlFor="adminStatus">Status</label>
                  <select
                    id="adminStatus"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="On time">On time</option>
                    <option value="Approaching">Approaching</option>
                    <option value="Delayed">Delayed</option>
                    <option value="Out of service">Out of service</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="adminCap">Capacity</label>
                  <input
                    id="adminCap"
                    type="number"
                    min="10"
                    max="80"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  />
                </div>
              </div>

              <div className="trip-buttons">
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? "Saving..." : editingId ? "Update Bus" : "Create Bus"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      setEditingId(null);
                      setFormData(emptyBusForm);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">MONGODB FLEET</span>
                <h2>Active buses</h2>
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
                      {bus.departureTime} → {bus.arrivalTime} · Cap: {bus.capacity || 45}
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

      {activeSection === "allocations" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">ACCOUNT &amp; BUS ALLOCATION</span>
              <h2>Students, faculty &amp; drivers</h2>
            </div>
          </div>
          <div className="schedule-table-wrap">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Assigned Bus</th>
                  <th>Primary Stop</th>
                  <th>Reassign</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="bus-number-cell">{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.assignedBusNumber}</td>
                    <td>{u.primaryStop}</td>
                    <td>
                      <select
                        aria-label={`Assign bus for ${u.name}`}
                        value={u.assignedBusNumber}
                        onChange={(e) =>
                          handleAllocateUser(u.id, e.target.value, u.primaryStop)
                        }
                      >
                        {buses.map((b) => (
                          <option key={b._id} value={b.busNumber}>
                            {b.busNumber}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeSection === "requests" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">REQUESTS &amp; COMPLAINTS</span>
              <h2>Student &amp; faculty submissions</h2>
            </div>
          </div>
          {requests.length === 0 ? (
            <EmptyState
              title="No requests recorded"
              description="Student complaints, absence alerts, and faculty messages appear here."
            />
          ) : (
            <div className="notification-list">
              {requests.map((req) => (
                <article className="notification-item" key={req._id}>
                  <div style={{ flex: 1 }}>
                    <strong>
                      {req.type} · {req.userName} ({req.userRole})
                    </strong>
                    <p>{req.message}</p>
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="details-btn"
                        onClick={() => updateRequestStatus(req._id, "Reviewed")}
                      >
                        Review
                      </button>
                      <button
                        type="button"
                        className="details-btn"
                        onClick={() => updateRequestStatus(req._id, "Resolved")}
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                  <StatusBadge status={req.status} />
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeSection === "reports" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">MONGODB ANALYTICS</span>
                <h2>Transportation summary report</h2>
              </div>
            </div>
            <dl className="profile-meta">
              <div>
                <dt>Total fleet buses</dt>
                <dd>{report?.totalBuses ?? buses.length}</dd>
              </div>
              <div>
                <dt>Active trips</dt>
                <dd>{report?.activeTrips ?? 0}</dd>
              </div>
              <div>
                <dt>Delayed buses</dt>
                <dd>{report?.delayedBuses ?? 0}</dd>
              </div>
              <div>
                <dt>Total complaints</dt>
                <dd>{report?.complaintsCount ?? 0}</dd>
              </div>
              <div>
                <dt>Absence notices</dt>
                <dd>{report?.absenceCount ?? 0}</dd>
              </div>
              <div>
                <dt>Advisor lateness alerts</dt>
                <dd>{report?.advisorAlertsCount ?? 0}</dd>
              </div>
            </dl>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">PASSENGER CAPACITY</span>
                <h2>Allocation by bus</h2>
              </div>
            </div>
            <div className="notification-list">
              {(report?.passengersByBus || []).map((item) => (
                <article className="notification-item" key={item.busNumber}>
                  <div style={{ flex: 1 }}>
                    <strong>
                      {item.busNumber} · {item.route}
                    </strong>
                    <p>
                      Allocated passengers: {item.allocatedCount} / {item.capacity}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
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
              <h2>Live bus location map</h2>
            </div>
          </div>
          <BusMap selectedBus={selectedBus || buses[0]} />
        </section>
      )}

      {activeSection === "profile" && (
        <>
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
                <dd>{buses.length} buses</dd>
              </div>
            </dl>
          </section>
          <JwtAccessPanel user={user} onUnauthorized={onUnauthorized} />
        </>
      )}
    </DashboardLayout>
  );
}

export default AdminDashboard;
