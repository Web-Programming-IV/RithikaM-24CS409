import { useCallback, useEffect, useState } from "react";
import BusMap from "../../components/BusMap.jsx";
import BusSchedulePanel from "../../components/BusSchedulePanel.jsx";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import FeedbackBanner from "../../components/FeedbackBanner.jsx";
import JwtAccessPanel from "../../components/JwtAccessPanel.jsx";
import MetricCard from "../../components/MetricCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import {
  campusrideService,
  getTodayDate,
} from "../../services/campusrideService.js";
import { apiRequest } from "../../utils/apiClient.js";
import { validateBusForm } from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "leaves", label: "Faculty Leaves & Cover", short: "FL" },
  { key: "attendance", label: "Attendance & Overrides", short: "AT" },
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
  assignments,
  socketStatus,
  lastLiveEvent,
  realtimeTick = 0,
  latestSummaries = {},
  loading,
  error,
  onRetry,
  onReloadBuses,
  onRefreshNotifications,
  onRefreshRequests,
  onRefreshAssignments,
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

  // Faculty Leaves & Replacements state
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [allLeaves, setAllLeaves] = useState([]);
  const [availableByLeave, setAvailableByLeave] = useState({});
  const [selectedReplacement, setSelectedReplacement] = useState({});
  const [leaveDecisionConfirm, setLeaveDecisionConfirm] = useState(null);

  // Attendance Override state
  const [attBus, setAttBus] = useState("CR-08");
  const [attType, setAttType] = useState("MORNING");
  const [attDate, setAttDate] = useState(getTodayDate());
  const [attData, setAttData] = useState(null);
  const [overrideReasonMap, setOverrideReasonMap] = useState({});

  const [replacementBusId, setReplacementBusId] = useState("");
  const [replacementNumber, setReplacementNumber] = useState("CR-19");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadAdminData = useCallback(async () => {
    try {
      const [userList, summary, pending, all] = await Promise.all([
        apiRequest("/api/auth/users", {}, onUnauthorized),
        apiRequest(`/api/reports/summary?date=${getTodayDate()}`, {}, onUnauthorized),
        campusrideService.getPendingLeaves(onUnauthorized),
        campusrideService.getAllLeaves(onUnauthorized),
      ]);
      setUsers(Array.isArray(userList) ? userList : []);
      setReport(summary);
      const pendingList = Array.isArray(pending) ? pending : [];
      setPendingLeaves(pendingList);
      setAllLeaves(Array.isArray(all) ? all : []);

      // Fetch available replacement faculty for each pending leave
      const availEntries = await Promise.all(
        pendingList.map(async (leave) => {
          const list = await campusrideService.getAvailableReplacements(
            {
              startDate: leave.startDate,
              endDate: leave.endDate,
              excludeFacultyId: leave.faculty,
            },
            onUnauthorized,
          );
          return [leave._id, Array.isArray(list) ? list : []];
        }),
      );
      const map = Object.fromEntries(availEntries);
      setAvailableByLeave(map);
      setSelectedReplacement((prev) => {
        const next = { ...prev };
        for (const [lid, list] of availEntries) {
          if (!next[lid] && list[0]) {
            next[lid] = list[0]._id;
          }
        }
        return next;
      });
    } catch {
      // Handled gracefully
    }
  }, [onUnauthorized]);

  const loadAttendanceForAdmin = useCallback(async () => {
    if (!attBus) {
      return;
    }
    try {
      const res = await campusrideService.getTripAttendance(
        { busNumber: attBus, tripType: attType, date: attDate },
        onUnauthorized,
      );
      setAttData(res);
    } catch {
      setAttData(null);
    }
  }, [attBus, attType, attDate, onUnauthorized]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, buses.length, requests.length, realtimeTick]);

  useEffect(() => {
    loadAttendanceForAdmin();
  }, [loadAttendanceForAdmin, realtimeTick]);

  async function executeLeaveDecision() {
    if (!leaveDecisionConfirm || submitting) {
      return;
    }
    const { leave, decision } = leaveDecisionConfirm;
    const replacementFacultyId = selectedReplacement[leave._id];
    if (decision === "APPROVED" && !replacementFacultyId) {
      setLeaveDecisionConfirm(null);
      setFeedback({
        type: "error",
        message: "Select an available replacement faculty member before approving.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await campusrideService.decideLeaveRequest(
        leave._id,
        {
          decision,
          replacementFacultyId: decision === "APPROVED" ? replacementFacultyId : undefined,
          reviewNote:
            decision === "APPROVED"
              ? "Approved with temporary replacement faculty"
              : "Rejected by Transport Admin",
        },
        onUnauthorized,
      );
      setLeaveDecisionConfirm(null);
      setFeedback({ type: "success", message: res.message });
      await Promise.all([
        loadAdminData(),
        onRefreshAssignments(),
        onRefreshNotifications(),
      ]);
    } catch (err) {
      setLeaveDecisionConfirm(null);
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminOverride(record, nextStatus) {
    const reason = (overrideReasonMap[record._id] || "").trim();
    if (reason.length < 3) {
      setFeedback({
        type: "error",
        message: `Admin override for ${record.studentName} requires a mandatory reason (min 3 characters).`,
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await campusrideService.markAttendance(
        {
          attendanceId: record._id,
          status: nextStatus,
          physicalVerified: nextStatus === "PRESENT",
          reason,
        },
        onUnauthorized,
      );
      setOverrideReasonMap((prev) => ({ ...prev, [record._id]: "" }));
      setFeedback({ type: "success", message: `${res.message} (Audit recorded)` });
      await Promise.all([loadAttendanceForAdmin(), loadAdminData()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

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
      socketStatus={socketStatus}
      lastLiveEvent={lastLiveEvent}
      onLogout={onLogout}
    >
      <ConfirmDialog
        open={Boolean(leaveDecisionConfirm)}
        title={
          leaveDecisionConfirm?.decision === "APPROVED"
            ? "Approve Faculty Leave & Assign Replacement"
            : "Reject Faculty Leave Request"
        }
        message={
          leaveDecisionConfirm
            ? leaveDecisionConfirm.decision === "APPROVED"
              ? `Approve leave for ${leaveDecisionConfirm.leave.facultyName} (${leaveDecisionConfirm.leave.startDate} to ${leaveDecisionConfirm.leave.endDate}) and create a temporary assignment? The permanent faculty assignment on ${leaveDecisionConfirm.leave.busNumber} will remain unchanged.`
              : `Reject the leave request from ${leaveDecisionConfirm.leave.facultyName}?`
            : ""
        }
        confirmLabel={
          leaveDecisionConfirm?.decision === "APPROVED" ? "Approve & Assign" : "Reject Leave"
        }
        tone={leaveDecisionConfirm?.decision === "REJECTED" ? "danger" : "primary"}
        busy={submitting}
        onCancel={() => setLeaveDecisionConfirm(null)}
        onConfirm={executeLeaveDecision}
      />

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
              <p>
                Real-time MongoDB overview of buses, attendance trips, student travel
                notices, and faculty leave replacements.
              </p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setActiveSection("leaves")}
            >
              Pending Leaves ({pendingLeaves.length})
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Total buses (MongoDB)"
              value={loading ? "..." : String(buses.length).padStart(2, "0")}
              note={`${report?.activeTrips || 0} trips active · ${report?.activeTravelNoticesToday || 0} travel notices today`}
            />
            <MetricCard
              label="Pending faculty leaves"
              value={String(pendingLeaves.length).padStart(2, "0")}
              note={`${report?.activeFacultyReplacements || 0} temporary replacements active`}
            />
            <MetricCard
              label="Registered accounts"
              value={String(users.length).padStart(2, "0")}
              note={`Students: ${report?.roleCounts?.Student || 0} · Faculty: ${report?.roleCounts?.Faculty || 0} · Drivers: ${report?.roleCounts?.Driver || 0}`}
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

      {activeSection === "leaves" && (
        <div className="schedule-stack">
          <section className="dashboard-panel full-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">ADMIN WORKFLOW · FACULTY LEAVE</span>
                <h2>Pending Faculty Leave Requests ({pendingLeaves.length})</h2>
              </div>
              <span className="sample-tag">Permanent assignments preserved</span>
            </div>
            {pendingLeaves.length === 0 ? (
              <EmptyState
                title="No pending faculty leave requests"
                description="When faculty submit unavailability requests, they appear here for approval and temporary replacement assignment."
              />
            ) : (
              <div className="notification-list">
                {pendingLeaves.map((leave) => {
                  const availList = availableByLeave[leave._id] || [];
                  return (
                    <article className="notification-item" key={leave._id}>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {leave.facultyName} · Bus {leave.busNumber} ({leave.startDate} to{" "}
                          {leave.endDate})
                        </strong>
                        <p>
                          Reason: {leave.reason}
                          {leave.description ? ` — ${leave.description}` : ""}
                        </p>
                        <div className="filter-bar" style={{ marginTop: "10px" }}>
                          <select
                            className="filter-select"
                            value={selectedReplacement[leave._id] || ""}
                            onChange={(e) =>
                              setSelectedReplacement((prev) => ({
                                ...prev,
                                [leave._id]: e.target.value,
                              }))
                            }
                            aria-label={`Select replacement faculty for ${leave.facultyName}`}
                          >
                            {availList.length === 0 ? (
                              <option value="">No available faculty</option>
                            ) : (
                              availList.map((f) => (
                                <option key={f._id} value={f._id}>
                                  {f.name} ({f.department})
                                </option>
                              ))
                            )}
                          </select>
                          <button
                            type="button"
                            className="details-btn"
                            disabled={submitting || availList.length === 0}
                            onClick={() =>
                              setLeaveDecisionConfirm({ leave, decision: "APPROVED" })
                            }
                          >
                            Approve &amp; Assign Cover
                          </button>
                          <button
                            type="button"
                            className="details-btn details-btn-danger"
                            disabled={submitting}
                            onClick={() =>
                              setLeaveDecisionConfirm({ leave, decision: "REJECTED" })
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                      <StatusBadge status={leave.status} />
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">SEPARATE TEMPORARY TABLE</span>
                  <h2>Temporary Faculty Assignments</h2>
                </div>
              </div>
              {assignments.length === 0 ? (
                <EmptyState
                  title="No temporary assignments yet"
                  description="Approved leave replacements appear here without modifying permanent bus faculty assignments."
                />
              ) : (
                <div className="notification-list">
                  {assignments.map((a) => (
                    <article className="notification-item" key={a._id}>
                      <div style={{ flex: 1 }}>
                        <strong>
                          Bus {a.busNumber} · Cover: {a.replacementFacultyName}
                        </strong>
                        <p>
                          Covering for {a.originalFacultyName} ({a.startDate} to {a.endDate})
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">AUDIT LOG</span>
                  <h2>All Faculty Leave History</h2>
                </div>
              </div>
              {allLeaves.length === 0 ? (
                <EmptyState
                  title="No leave history"
                  description="All reviewed and pending leave requests are listed here."
                />
              ) : (
                <div className="notification-list">
                  {allLeaves.map((l) => (
                    <article className="notification-item" key={l._id}>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {l.facultyName} ({l.busNumber})
                        </strong>
                        <p>
                          {l.startDate} to {l.endDate} · {l.reason}
                        </p>
                      </div>
                      <StatusBadge status={l.status} />
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {activeSection === "attendance" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading panel-heading-wrap">
            <div>
              <span className="dashboard-eyebrow">AUDITED ATTENDANCE OVERRIDES</span>
              <h2>Trip Attendance Summary &amp; Correction History</h2>
            </div>
            <div className="filter-bar">
              <select
                className="filter-select"
                value={attBus}
                onChange={(e) => setAttBus(e.target.value)}
                aria-label="Filter bus"
              >
                {buses.map((b) => (
                  <option key={b._id} value={b.busNumber}>
                    {b.busNumber}
                  </option>
                ))}
              </select>
              <select
                className="filter-select"
                value={attType}
                onChange={(e) => setAttType(e.target.value)}
                aria-label="Trip type"
              >
                <option value="MORNING">MORNING</option>
                <option value="EVENING">EVENING</option>
              </select>
              <input
                type="date"
                className="filter-input"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
              />
            </div>
          </div>

          {(latestSummaries[`${attBus}:${attType}`] || attData?.counts) && (() => {
            const c = latestSummaries[`${attBus}:${attType}`] || attData.counts;
            return (
              <div className="live-sync-strip" data-testid="admin-live-summary">
                <span>
                  <strong>Live Bus {attBus} ({attType}) Sync:</strong> Assigned: {c.totalStudents} ·
                  Expected: {c.expectedPassengers ?? Math.max(0, c.totalStudents - c.notTravellingCount)} ·
                  Actual Boarded: {c.presentCount} · Absent: {c.absentCount} · Not Travelling:{" "}
                  {c.notTravellingCount} · Not Confirmed: {c.notConfirmedCount} · Remaining Seats:{" "}
                  {c.remainingSeats ?? Math.max(0, (c.capacity || 45) - c.presentCount)}/{c.capacity ?? 45}
                </span>
              </div>
            );
          })()}

          {!attData?.trip ? (
            <EmptyState
              title={`No ${attType} trip found for ${attBus} on ${attDate}`}
              description="Trips appear here once the driver starts a morning trip or faculty starts an evening trip."
            />
          ) : (
            <div className="schedule-table-wrap">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Reg No</th>
                    <th>Student</th>
                    <th>Status</th>
                    <th>Correction Audit</th>
                    <th>Admin Override (Mandatory Reason)</th>
                  </tr>
                </thead>
                <tbody>
                  {attData.records.map((rec) => (
                    <tr key={rec._id}>
                      <td className="bus-number-cell">{rec.registerNumber || "—"}</td>
                      <td>{rec.studentName}</td>
                      <td>
                        <StatusBadge status={rec.status} />
                      </td>
                      <td>
                        {rec.correctionHistory?.length ? (
                          rec.correctionHistory.map((h, i) => (
                            <div className="audit-pill" key={i}>
                              {h.previousStatus} → {h.newStatus} ({h.reason})
                            </div>
                          ))
                        ) : (
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>
                            No edits
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="attendance-actions-cell">
                          <input
                            type="text"
                            className="filter-input"
                            placeholder="Override reason..."
                            value={overrideReasonMap[rec._id] || ""}
                            onChange={(e) =>
                              setOverrideReasonMap((prev) => ({
                                ...prev,
                                [rec._id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="details-btn"
                            disabled={submitting}
                            onClick={() => handleAdminOverride(rec, "PRESENT")}
                          >
                            Set Present
                          </button>
                          <button
                            type="button"
                            className="details-btn details-btn-danger"
                            disabled={submitting}
                            onClick={() =>
                              handleAdminOverride(rec, "ABSENT / NO SHOW")
                            }
                          >
                            Set Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeSection === "fleet" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">BUS CRUD</span>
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
              <span className="dashboard-eyebrow">PERMANENT ALLOCATIONS</span>
              <h2>Students, faculty &amp; drivers</h2>
            </div>
          </div>
          <div className="schedule-table-wrap">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>ID / Reg No</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Assigned Bus</th>
                  <th>Primary Stop</th>
                  <th>Reassign</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="bus-number-cell">
                      {u.registerNumber || u.employeeId || "—"}
                    </td>
                    <td>{u.name}</td>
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
              description="Student complaints and faculty messages appear here."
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
                <h2>Daily transportation &amp; attendance report</h2>
              </div>
            </div>
            <dl className="profile-meta">
              <div>
                <dt>Total fleet buses</dt>
                <dd>{report?.totalBuses ?? buses.length}</dd>
              </div>
              <div>
                <dt>Not travelling notices today</dt>
                <dd>{report?.activeTravelNoticesToday ?? 0}</dd>
              </div>
              <div>
                <dt>Pending faculty leaves</dt>
                <dd>{report?.pendingFacultyLeaves ?? 0}</dd>
              </div>
              <div>
                <dt>Active faculty replacements</dt>
                <dd>{report?.activeFacultyReplacements ?? 0}</dd>
              </div>
              <div>
                <dt>Total complaints</dt>
                <dd>{report?.complaintsCount ?? 0}</dd>
              </div>
            </dl>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">BUS-WISE PASSENGER COUNTS</span>
                <h2>Expected vs boarded today</h2>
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
                      Permanent Faculty: {item.permanentFacultyName} · Assigned:{" "}
                      {item.allocatedCount} · Expected: {item.expectedCount} · Morning:{" "}
                      {item.morningBoarded} · Evening: {item.eveningBoarded}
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
