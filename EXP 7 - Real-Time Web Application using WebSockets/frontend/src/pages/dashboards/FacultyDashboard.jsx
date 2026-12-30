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
import {
  validateCommuteRequestForm,
  validateLeaveRequestForm,
} from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "attendance", label: "Evening Attendance", short: "EA" },
  { key: "leave", label: "Leave Request", short: "LR" },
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
  onUnauthorized,
  onLogout,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [serviceDate, setServiceDate] = useState(getTodayDate());
  const [searchQuery, setSearchQuery] = useState("");
  const [eveningData, setEveningData] = useState(null);
  const [busNotices, setBusNotices] = useState(null);
  const [verifiedMap, setVerifiedMap] = useState({});
  const [departureNote, setDepartureNote] = useState(
    "All boarding students verified; cleared for departure.",
  );
  const [confirmDepartureOpen, setConfirmDepartureOpen] = useState(false);

  const [leaveData, setLeaveData] = useState({
    leaves: [],
    replacementDuties: [],
    myBusReplacements: [],
  });
  const [leaveForm, setLeaveForm] = useState({
    startDate: getTodayDate(),
    endDate: getTodayDate(),
    reason: "",
    description: "",
  });
  const [leaveErrors, setLeaveErrors] = useState({});

  const [formValues, setFormValues] = useState({
    type: "Faculty Message",
    stopName: user.primaryStop || "Medical College Junction",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const today = getTodayDate();
  const activeCoverDuties = (assignments || []).filter(
    (a) =>
      a.replacementFaculty === user.id &&
      a.status === "ACTIVE" &&
      a.startDate <= today &&
      a.endDate >= today,
  );
  const activeBusReplacement = (assignments || []).find(
    (a) =>
      a.busNumber === user.assignedBusNumber &&
      a.status === "ACTIVE" &&
      a.startDate <= today &&
      a.endDate >= today,
  );

  const accessibleBusNumbers = Array.from(
    new Set([
      user.assignedBusNumber,
      ...activeCoverDuties.map((d) => d.busNumber),
    ].filter(Boolean)),
  );

  const activeBusNumber =
    selectedBus?.busNumber || accessibleBusNumbers[0] || buses[0]?.busNumber;
  const assignedBus =
    buses.find((b) => b.busNumber === activeBusNumber) || buses[0] || null;

  const loadFacultyWorkspace = useCallback(async () => {
    if (!activeBusNumber) {
      return;
    }
    setAttendanceLoading(true);
    try {
      const [eveningRes, noticesRes, myLeaveRes] = await Promise.all([
        campusrideService.getTripAttendance(
          {
            busNumber: activeBusNumber,
            tripType: "EVENING",
            date: serviceDate,
            search: searchQuery,
          },
          onUnauthorized,
        ),
        campusrideService.getBusTravelNotices(activeBusNumber, serviceDate, onUnauthorized),
        campusrideService.getMyLeaveData(onUnauthorized),
      ]);
      setEveningData(eveningRes);
      setBusNotices(noticesRes);
      setLeaveData(myLeaveRes);
    } catch {
      // Handled gracefully
    } finally {
      setAttendanceLoading(false);
    }
  }, [activeBusNumber, serviceDate, searchQuery, onUnauthorized]);

  useEffect(() => {
    loadFacultyWorkspace();
  }, [loadFacultyWorkspace, realtimeTick]);

  async function handleStartEveningTrip() {
    const busNo = assignedBus?.busNumber || activeBusNumber;
    if (!busNo || submitting) {
      return;
    }
    setSubmitting(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await campusrideService.startTrip(
        {
          busNumber: busNo,
          tripType: "EVENING",
          serviceDate,
        },
        onUnauthorized,
      );
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadFacultyWorkspace(), onReloadBuses(), onRefreshNotifications()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkStudent(record, nextStatus) {
    if (submitting) {
      return;
    }
    const isVerified = Boolean(verifiedMap[record._id]);
    if (nextStatus === "PRESENT" && !isVerified) {
      setFeedback({
        type: "error",
        message: `Verify ${record.studentName} physically on board before marking PRESENT.`,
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
        },
        onUnauthorized,
      );
      setFeedback({ type: "success", message: res.message });
      await loadFacultyWorkspace();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDeparture() {
    if (!eveningData?.trip || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await campusrideService.confirmEveningDeparture(
        eveningData.trip._id,
        departureNote,
        onUnauthorized,
      );
      setConfirmDepartureOpen(false);
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadFacultyWorkspace(), onRefreshNotifications()]);
    } catch (err) {
      setConfirmDepartureOpen(false);
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEndEveningTrip() {
    if (!eveningData?.trip || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await campusrideService.endTrip(eveningData.trip._id, onUnauthorized);
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadFacultyWorkspace(), onReloadBuses(), onRefreshNotifications()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLeaveSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateLeaveRequestForm(leaveForm);
    if (Object.keys(errors).length > 0) {
      setLeaveErrors(errors);
      setFeedback({ type: "error", message: "Please fix the highlighted leave form fields." });
      return;
    }

    setSubmitting(true);
    setLeaveErrors({});
    setFeedback({ type: "", message: "" });
    try {
      const res = await campusrideService.submitLeaveRequest(leaveForm, onUnauthorized);
      setFeedback({ type: "success", message: res.message });
      setLeaveForm({
        startDate: today,
        endDate: today,
        reason: "",
        description: "",
      });
      await Promise.all([loadFacultyWorkspace(), onRefreshNotifications()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMessageSubmit(event) {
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

  const eveningTrip = eveningData?.trip;
  const counts = latestSummaries[`${activeBusNumber}:EVENING`] || eveningData?.counts || {
    totalStudents: 0,
    expectedPassengers: 0,
    actualPassengers: 0,
    presentCount: 0,
    absentCount: 0,
    notTravellingCount: busNotices?.notTravellingCount || 0,
    notConfirmedCount: 0,
    capacity: assignedBus?.capacity || 45,
    remainingSeats: assignedBus?.capacity || 45,
  };
  const records = eveningData?.records || [];

  return (
    <DashboardLayout
      role="Faculty"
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
        open={confirmDepartureOpen}
        title="Confirm Evening Attendance & Authorize Departure"
        message={`Confirm ${counts.presentCount} boarded students on Bus ${assignedBus?.busNumber} and notify the driver that departure is authorized?`}
        confirmLabel="Confirm & Authorize Departure"
        busy={submitting}
        onCancel={() => setConfirmDepartureOpen(false)}
        onConfirm={handleConfirmDeparture}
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

      {activeCoverDuties.length > 0 && (
        <div className="highlight-banner-card">
          <strong>
            Temporary Replacement Duty Assigned:{" "}
            {activeCoverDuties.map((d) => `${d.busNumber} (${d.startDate} to ${d.endDate})`).join(", ")}
          </strong>
          <p>
            You are temporarily covering evening attendance for{" "}
            {activeCoverDuties[0].originalFacultyName}. Permanent assignments remain unchanged.
          </p>
        </div>
      )}

      {activeBusReplacement && (
        <div className="highlight-banner-card">
          <strong>
            Replacement Covered on {activeBusReplacement.busNumber} (
            {activeBusReplacement.startDate} to {activeBusReplacement.endDate})
          </strong>
          <p>
            {activeBusReplacement.replacementFacultyName} is assigned as temporary cover for{" "}
            {activeBusReplacement.originalFacultyName}.
          </p>
        </div>
      )}

      {activeSection === "overview" && (
        <>
          <div className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">FACULTY TRANSPORT DESK</span>
              <h1>Good morning, {user.name}.</h1>
              <p>
                Permanent Bus: {user.assignedBusNumber} · Verify evening boarding,
                authorize departure, and manage leave requests.
              </p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setActiveSection("attendance")}
            >
              Open Evening Attendance
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned shuttle"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus?.route || "Loading route"}
            />
            <MetricCard
              label="Evening boarded / capacity"
              value={`${counts.presentCount} / ${assignedBus?.capacity || 45}`}
              note={`Not travelling today: ${busNotices?.notTravellingCount || 0}`}
            />
            <MetricCard
              label="Evening departure"
              value={
                <StatusBadge
                  status={eveningTrip ? eveningTrip.status : "Not Started"}
                />
              }
              note="Faculty confirmation notifies the driver"
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">STUDENT NOTICES</span>
                  <h2>Not Travelling Today ({busNotices?.notTravellingCount || 0})</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("attendance")}
                >
                  Evening attendance →
                </button>
              </div>
              {!busNotices || busNotices.notices.length === 0 ? (
                <EmptyState
                  title="No student absence notices today"
                  description="All assigned students are expected unless marked absent during boarding."
                />
              ) : (
                <div className="notification-list">
                  {busNotices.notices.map((n) => (
                    <article className="notification-item" key={n._id}>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {n.studentName} ({n.registerNumber})
                        </strong>
                        <p>
                          Reason: {n.reason} · Stop: {n.pickupStop}
                        </p>
                      </div>
                      <StatusBadge status="NOT TRAVELLING" />
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">LEAVE STATUS</span>
                  <h2>Recent leave requests</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("leave")}
                >
                  Request leave →
                </button>
              </div>
              {leaveData.leaves.length === 0 ? (
                <EmptyState
                  title="No leave requests submitted"
                  description="Submit a leave or unavailability request when you cannot supervise evening boarding."
                />
              ) : (
                <div className="notification-list">
                  {leaveData.leaves.slice(0, 3).map((l) => (
                    <article className="notification-item" key={l._id}>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {l.startDate} to {l.endDate}
                        </strong>
                        <p>{l.reason}</p>
                      </div>
                      <StatusBadge status={l.status} />
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {activeSection === "attendance" && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading panel-heading-wrap">
            <div>
              <span className="dashboard-eyebrow">FACULTY WORKFLOW · EVENING TRIP</span>
              <h2>
                Evening Attendance · Bus {assignedBus?.busNumber} ({serviceDate})
              </h2>
            </div>
            <div className="filter-bar">
              {accessibleBusNumbers.length > 1 && (
                <select
                  className="filter-select"
                  value={activeBusNumber}
                  onChange={(e) =>
                    setSelectedBus(buses.find((b) => b.busNumber === e.target.value) || null)
                  }
                  aria-label="Select bus"
                >
                  {accessibleBusNumbers.map((bn) => (
                    <option key={bn} value={bn}>
                      {bn} {bn === user.assignedBusNumber ? "(Permanent)" : "(Temp Cover)"}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="date"
                className="filter-input"
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
                aria-label="Service date"
              />
              {!eveningTrip ? (
                <button
                  type="button"
                  className="button button-primary button-small"
                  disabled={submitting}
                  onClick={handleStartEveningTrip}
                >
                  {submitting ? "Starting..." : "Start Evening Trip"}
                </button>
              ) : (
                <>
                  {eveningTrip.status !== "DEPARTURE_CONFIRMED" &&
                    eveningTrip.status !== "COMPLETED" && (
                      <button
                        type="button"
                        className="button button-primary button-small"
                        disabled={submitting}
                        onClick={() => setConfirmDepartureOpen(true)}
                      >
                        Confirm &amp; Authorize Departure
                      </button>
                    )}
                  {eveningTrip.status !== "COMPLETED" && (
                    <button
                      type="button"
                      className="button button-outline button-small"
                      disabled={submitting}
                      onClick={handleEndEveningTrip}
                    >
                      End Trip
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="dashboard-metrics" style={{ marginBottom: "12px" }}>
            <MetricCard
              highlight
              label="Evening boarded / capacity"
              value={`${counts.presentCount} / ${counts.capacity ?? assignedBus?.capacity ?? 45}`}
              note={`Remaining seats: ${counts.remainingSeats ?? Math.max(0, (assignedBus?.capacity || 45) - counts.presentCount)}`}
            />
            <MetricCard
              label="Expected / Assigned"
              value={`${counts.expectedPassengers ?? Math.max(0, (counts.totalStudents || 0) - (counts.notTravellingCount || 0))} / ${counts.totalStudents}`}
              note={`Absent: ${counts.absentCount} · Not Confirmed: ${counts.notConfirmedCount}`}
            />
            <MetricCard
              label="Not Travelling Notices"
              value={String(counts.notTravellingCount)}
              note={`Expected riders: ${busNotices?.expectedPassengerCount ?? counts.expectedPassengers ?? counts.totalStudents}`}
            />
          </div>

          <div className="live-sync-strip" data-testid="faculty-live-summary">
            <span>
              <strong>Live Sync:</strong> Assigned: {counts.totalStudents} · Expected:{" "}
              {counts.expectedPassengers ?? counts.totalStudents} · Actual Boarded:{" "}
              {counts.presentCount} · Absent: {counts.absentCount} · Not Travelling:{" "}
              {counts.notTravellingCount} · Not Confirmed: {counts.notConfirmedCount} ·
              Remaining Seats: {counts.remainingSeats ?? 45}/{counts.capacity ?? 45}
            </span>
          </div>

          <div className="filter-bar" style={{ marginBottom: "14px" }}>
            <input
              type="search"
              className="filter-input"
              style={{ minWidth: "260px" }}
              placeholder="Search student by name or register number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {eveningTrip && eveningTrip.status !== "DEPARTURE_CONFIRMED" && (
              <input
                type="text"
                className="filter-input"
                style={{ minWidth: "280px", flex: 1 }}
                value={departureNote}
                onChange={(e) => setDepartureNote(e.target.value)}
                placeholder="Departure note for driver..."
              />
            )}
            {eveningTrip && <StatusBadge status={eveningTrip.status} />}
          </div>

          {attendanceLoading ? (
            <FeedbackBanner type="loading" message="Loading evening attendance roster..." />
          ) : !eveningTrip ? (
            <EmptyState
              title="Evening trip not started yet"
              description="Click 'Start Evening Trip' to load assigned students from MongoDB and verify evening boarding."
              actionLabel="Start Evening Trip"
              onAction={handleStartEveningTrip}
            />
          ) : (
            <div className="schedule-table-wrap">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Reg No</th>
                    <th>Student</th>
                    <th>Drop Stop</th>
                    <th>Status</th>
                    <th>Verify &amp; Mark</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => {
                    const locked = eveningTrip.status === "DEPARTURE_CONFIRMED";
                    const isChecked =
                      Boolean(verifiedMap[rec._id]) || rec.status === "PRESENT";
                    return (
                      <tr key={rec._id}>
                        <td className="bus-number-cell">{rec.registerNumber || "—"}</td>
                        <td>
                          <strong>{rec.studentName}</strong>
                          {rec.travelNotice && (
                            <div className="audit-pill">
                              Notice: {rec.travelNotice.reason}
                            </div>
                          )}
                        </td>
                        <td>{rec.pickupStop}</td>
                        <td>
                          <StatusBadge status={rec.status} />
                        </td>
                        <td>
                          {locked ? (
                            <span style={{ fontSize: "11px", color: "var(--muted)" }}>
                              Departure Authorized
                            </span>
                          ) : (
                            <div className="attendance-actions-cell">
                              <label className="verify-check-label">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) =>
                                    setVerifiedMap((prev) => ({
                                      ...prev,
                                      [rec._id]: e.target.checked,
                                    }))
                                  }
                                />
                                Verified on bus
                              </label>
                              <button
                                type="button"
                                className="details-btn"
                                disabled={submitting}
                                onClick={() => handleMarkStudent(rec, "PRESENT")}
                              >
                                Mark Present
                              </button>
                              <button
                                type="button"
                                className="details-btn details-btn-danger"
                                disabled={submitting}
                                onClick={() =>
                                  handleMarkStudent(rec, "ABSENT / NO SHOW")
                                }
                              >
                                Absent / No Show
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeSection === "leave" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">FACULTY LEAVE / UNAVAILABILITY</span>
                <h2>Submit leave request</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleLeaveSubmit} noValidate>
              <div className="form-row-two">
                <div>
                  <label htmlFor="leaveStart">Start date</label>
                  <input
                    id="leaveStart"
                    type="date"
                    min={today}
                    className={leaveErrors.startDate ? "input-invalid" : ""}
                    value={leaveForm.startDate}
                    onChange={(e) => {
                      setLeaveForm({ ...leaveForm, startDate: e.target.value });
                      setLeaveErrors({ ...leaveErrors, startDate: undefined });
                    }}
                  />
                  {leaveErrors.startDate && (
                    <span className="field-error">{leaveErrors.startDate}</span>
                  )}
                </div>
                <div>
                  <label htmlFor="leaveEnd">End date</label>
                  <input
                    id="leaveEnd"
                    type="date"
                    min={leaveForm.startDate || today}
                    className={leaveErrors.endDate ? "input-invalid" : ""}
                    value={leaveForm.endDate}
                    onChange={(e) => {
                      setLeaveForm({ ...leaveForm, endDate: e.target.value });
                      setLeaveErrors({ ...leaveErrors, endDate: undefined });
                    }}
                  />
                  {leaveErrors.endDate && (
                    <span className="field-error">{leaveErrors.endDate}</span>
                  )}
                </div>
              </div>

              <label htmlFor="leaveReason">Reason</label>
              <input
                id="leaveReason"
                type="text"
                className={leaveErrors.reason ? "input-invalid" : ""}
                placeholder="e.g. Academic Conference / Medical Leave"
                value={leaveForm.reason}
                onChange={(e) => {
                  setLeaveForm({ ...leaveForm, reason: e.target.value });
                  setLeaveErrors({ ...leaveErrors, reason: undefined });
                }}
              />
              {leaveErrors.reason && (
                <span className="field-error">{leaveErrors.reason}</span>
              )}

              <label htmlFor="leaveDesc">Optional description</label>
              <textarea
                id="leaveDesc"
                rows="3"
                placeholder="Additional details for Transport Admin..."
                value={leaveForm.description}
                onChange={(e) =>
                  setLeaveForm({ ...leaveForm, description: e.target.value })
                }
              />

              <button type="submit" className="button button-primary" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Leave Request"}
              </button>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">MONGODB HISTORY</span>
                <h2>Your leave &amp; replacement history</h2>
              </div>
            </div>
            {leaveData.leaves.length === 0 ? (
              <EmptyState
                title="No leave history"
                description="Your submitted leave requests and assigned temporary replacements appear here."
              />
            ) : (
              <div className="notification-list">
                {leaveData.leaves.map((l) => {
                  const rep = leaveData.myBusReplacements.find(
                    (a) => a.leaveRequest === l._id,
                  );
                  return (
                    <article className="notification-item" key={l._id}>
                      <div style={{ flex: 1 }}>
                        <strong>
                          {l.startDate} to {l.endDate} · {l.reason}
                        </strong>
                        <p>{l.description || "No extra notes."}</p>
                        {rep && (
                          <div className="audit-pill">
                            Replacement: {rep.replacementFacultyName} ({rep.status})
                          </div>
                        )}
                      </div>
                      <StatusBadge status={l.status} />
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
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
                <span className="dashboard-eyebrow">FACULTY COMMUNICATION</span>
                <h2>Send transport message or report issue</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleMessageSubmit} noValidate>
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

              <button type="submit" className="button button-primary" disabled={submitting}>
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
                description="Submitted transport messages appear here."
              />
            ) : (
              <div className="notification-list">
                {requests.map((item) => (
                  <article className="notification-item" key={item._id}>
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
                <dt>Employee ID</dt>
                <dd>{user.employeeId || "FAC-101"}</dd>
              </div>
              <div>
                <dt>Permanent assigned bus</dt>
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
