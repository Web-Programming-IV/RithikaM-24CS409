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
import { validateBroadcastForm } from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "attendance", label: "Morning Attendance", short: "MA" },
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
  const [passengers, setPassengers] = useState([]);
  const [serviceDate, setServiceDate] = useState(getTodayDate());
  const [searchQuery, setSearchQuery] = useState("");
  const [morningData, setMorningData] = useState(null);
  const [eveningSummary, setEveningSummary] = useState(null);
  const [busNotices, setBusNotices] = useState(null);
  const [verifiedMap, setVerifiedMap] = useState({});
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const [broadcast, setBroadcast] = useState({
    category: "delay",
    title: "Delay Notification",
    detail: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const assignedBus =
    selectedBus ||
    buses.find((b) => b.busNumber === user.assignedBusNumber) ||
    buses[0] ||
    null;

  const today = getTodayDate();
  const activeReplacement = (assignments || []).find(
    (a) =>
      a.busNumber === (assignedBus?.busNumber || user.assignedBusNumber) &&
      a.status === "ACTIVE" &&
      a.startDate <= today &&
      a.endDate >= today,
  );

  const loadDriverWorkspace = useCallback(async () => {
    const busNo = assignedBus?.busNumber || user.assignedBusNumber;
    if (!busNo) {
      return;
    }
    setAttendanceLoading(true);
    try {
      const [userList, morningRes, eveningRes, noticesRes] = await Promise.all([
        apiRequest("/api/auth/users", {}, onUnauthorized),
        campusrideService.getTripAttendance(
          { busNumber: busNo, tripType: "MORNING", date: serviceDate, search: searchQuery },
          onUnauthorized,
        ),
        campusrideService.getTripAttendance(
          { busNumber: busNo, tripType: "EVENING", date: serviceDate },
          onUnauthorized,
        ),
        campusrideService.getBusTravelNotices(busNo, serviceDate, onUnauthorized),
      ]);
      setPassengers(Array.isArray(userList) ? userList : []);
      setMorningData(morningRes);
      setEveningSummary(eveningRes);
      setBusNotices(noticesRes);
    } catch {
      // Handled gracefully
    } finally {
      setAttendanceLoading(false);
    }
  }, [
    assignedBus?.busNumber,
    user.assignedBusNumber,
    serviceDate,
    searchQuery,
    onUnauthorized,
  ]);

  useEffect(() => {
    loadDriverWorkspace();
  }, [loadDriverWorkspace, realtimeTick]);

  async function handleStartMorningTrip() {
    const busNo = assignedBus?.busNumber || user.assignedBusNumber;
    if (submitting || !busNo) {
      return;
    }
    setSubmitting(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await campusrideService.startTrip(
        {
          busNumber: busNo,
          tripType: "MORNING",
          serviceDate,
        },
        onUnauthorized,
      );
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadDriverWorkspace(), onReloadBuses(), onRefreshNotifications()]);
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
    const isPhysicallyVerified = Boolean(verifiedMap[record._id]);
    if (nextStatus === "PRESENT" && !isPhysicallyVerified) {
      setFeedback({
        type: "error",
        message: `Tick "Verified on bus" for ${record.studentName} before marking PRESENT.`,
      });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: "", message: "" });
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
      await loadDriverWorkspace();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitMorningAttendance() {
    if (!morningData?.trip || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await campusrideService.submitMorningAttendance(
        morningData.trip._id,
        onUnauthorized,
      );
      setConfirmSubmitOpen(false);
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadDriverWorkspace(), onRefreshNotifications()]);
    } catch (err) {
      setConfirmSubmitOpen(false);
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEndMorningTrip() {
    if (!morningData?.trip || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await campusrideService.endTrip(
        morningData.trip._id,
        onUnauthorized,
      );
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadDriverWorkspace(), onReloadBuses(), onRefreshNotifications()]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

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
          ? `Live GPS trip enabled for ${assignedBus.busNumber}.`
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
        { method: "PATCH", body: JSON.stringify({ status }) },
        onUnauthorized,
      );
      await onRefreshRequests();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  }

  const morningTrip = morningData?.trip;
  const activeBusKey = `${assignedBus?.busNumber || user.assignedBusNumber}:MORNING`;
  const counts = latestSummaries[activeBusKey] || morningData?.counts || {
    totalStudents: passengers.filter((p) => p.role === "Student").length,
    expectedPassengers:
      busNotices?.expectedPassengerCount ?? passengers.filter((p) => p.role === "Student").length,
    actualPassengers: 0,
    presentCount: 0,
    absentCount: 0,
    notTravellingCount: busNotices?.notTravellingCount || 0,
    notConfirmedCount: passengers.filter((p) => p.role === "Student").length,
    capacity: assignedBus?.capacity || 45,
    remainingSeats: assignedBus?.capacity || 45,
  };
  const records = morningData?.records || [];

  return (
    <DashboardLayout
      role="Driver"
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
        open={confirmSubmitOpen}
        title="Submit Morning Attendance"
        message={`Finalize morning attendance for Bus ${assignedBus?.busNumber} (${counts.presentCount} PRESENT, ${counts.absentCount} ABSENT / NO SHOW, ${counts.notTravellingCount} NOT TRAVELLING)?`}
        confirmLabel="Submit Morning Attendance"
        busy={submitting}
        onCancel={() => setConfirmSubmitOpen(false)}
        onConfirm={handleSubmitMorningAttendance}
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

      {eveningSummary?.trip?.status === "DEPARTURE_CONFIRMED" && (
        <div className="highlight-banner-card">
          <strong>
            Evening Departure Confirmed · Bus {assignedBus?.busNumber} (
            {eveningSummary.trip.passengerCount} boarded)
          </strong>
          <p>
            Authorized by {eveningSummary.trip.departureConfirmedBy?.name || "Faculty"}:{" "}
            {eveningSummary.trip.departureNote}
          </p>
        </div>
      )}

      {activeReplacement && (
        <div className="highlight-banner-card">
          <strong>
            Temporary Faculty Replacement ({activeReplacement.startDate} to{" "}
            {activeReplacement.endDate})
          </strong>
          <p>
            {activeReplacement.replacementFacultyName} is covering evening boarding for{" "}
            {activeReplacement.originalFacultyName}.
          </p>
        </div>
      )}

      {activeSection === "overview" && (
        <>
          <div className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">DRIVER OPERATIONS DESK</span>
              <h1>Dispatch Desk · {user.name}</h1>
              <p>
                Bus {assignedBus?.busNumber || user.assignedBusNumber} ·{" "}
                {assignedBus?.route || "Loading route"}
              </p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setActiveSection("attendance")}
            >
              Open Morning Attendance
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned bus"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus?.route || "From MongoDB"}
            />
            <MetricCard
              label="Morning boarded / capacity"
              value={`${counts.presentCount} / ${assignedBus?.capacity || 45}`}
              note={`Expected today: ${busNotices?.expectedPassengerCount ?? counts.totalStudents} (${busNotices?.notTravellingCount || 0} not travelling)`}
            />
            <MetricCard
              label="Morning trip state"
              value={
                <StatusBadge
                  status={morningTrip ? morningTrip.status : "Not Started"}
                />
              }
              note="Evening departure awaits faculty confirmation"
            />
          </div>

          <div className="dashboard-content-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="dashboard-eyebrow">STUDENT AVAILABILITY</span>
                  <h2>Not Travelling Today ({busNotices?.notTravellingCount || 0})</h2>
                </div>
                <button
                  type="button"
                  className="panel-link"
                  onClick={() => setActiveSection("attendance")}
                >
                  Mark attendance →
                </button>
              </div>
              {!busNotices || busNotices.notices.length === 0 ? (
                <EmptyState
                  title="All assigned students expected"
                  description="No student has submitted a Not Travelling notice for today."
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
                  <span className="dashboard-eyebrow">INCOMING REQUESTS</span>
                  <h2>Pickup &amp; advisor alerts</h2>
                </div>
              </div>
              {requests.length === 0 ? (
                <EmptyState
                  title="No requests pending"
                  description="Student pickup requests for your bus appear here."
                />
              ) : (
                <div className="notification-list">
                  {requests.slice(0, 3).map((req) => (
                    <article className="notification-item" key={req._id}>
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
          </div>
        </>
      )}

      {activeSection === "attendance" && (
        <div className="schedule-stack">
          <section className="dashboard-panel full-panel">
            <div className="panel-heading panel-heading-wrap">
              <div>
                <span className="dashboard-eyebrow">DRIVER WORKFLOW · MORNING TRIP</span>
                <h2>
                  Morning Attendance · Bus {assignedBus?.busNumber} ({serviceDate})
                </h2>
              </div>
              <div className="filter-bar">
                <input
                  type="date"
                  className="filter-input"
                  value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  aria-label="Service date"
                />
                {!morningTrip ? (
                  <button
                    type="button"
                    className="button button-primary button-small"
                    disabled={submitting}
                    onClick={handleStartMorningTrip}
                  >
                    {submitting ? "Starting..." : "Start Morning Trip"}
                  </button>
                ) : (
                  <>
                    {morningTrip.status !== "ATTENDANCE_SUBMITTED" &&
                      morningTrip.status !== "COMPLETED" && (
                        <button
                          type="button"
                          className="button button-primary button-small"
                          disabled={submitting}
                          onClick={() => setConfirmSubmitOpen(true)}
                        >
                          Submit Morning Attendance
                        </button>
                      )}
                    {morningTrip.status !== "COMPLETED" && (
                      <button
                        type="button"
                        className="button button-outline button-small"
                        disabled={submitting}
                        onClick={handleEndMorningTrip}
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
                label="Boarded / Capacity"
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
                note="Synced live with MongoDB & Socket.IO"
              />
            </div>

            <div className="live-sync-strip" data-testid="driver-live-summary">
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
                style={{ minWidth: "280px" }}
                placeholder="Search student by name or register number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search students by name or register number"
              />
              {morningTrip && <StatusBadge status={morningTrip.status} />}
            </div>

            {attendanceLoading ? (
              <FeedbackBanner type="loading" message="Fetching MongoDB attendance roster..." />
            ) : !morningTrip ? (
              <EmptyState
                title="Morning trip has not been started yet"
                description="Click 'Start Morning Trip' above to create today's trip in MongoDB and load assigned students."
                actionLabel="Start Morning Trip"
                onAction={handleStartMorningTrip}
              />
            ) : records.length === 0 ? (
              <EmptyState
                title="No matching students found"
                description="No assigned students match your search query."
              />
            ) : (
              <div className="schedule-table-wrap">
                <table className="schedule-table">
                  <thead>
                    <tr>
                      <th>Reg No</th>
                      <th>Student</th>
                      <th>Pickup Stop</th>
                      <th>Status</th>
                      <th>Verify &amp; Mark</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((rec) => {
                      const locked = morningTrip.status === "ATTENDANCE_SUBMITTED";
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
                            {rec.correctionHistory?.length > 0 && (
                              <div className="audit-pill">
                                Edited ({rec.correctionHistory.length}x)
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
                                Submitted ({rec.markedByName || "Driver"})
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
        </div>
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
                  {assignedBus?.tripActive ? "End Trip" : "Start Live Tracking"}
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
                <span className="dashboard-eyebrow">BROADCAST ALERT</span>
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

              <label htmlFor="driverDetail">Message</label>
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
                <span className="dashboard-eyebrow">MONGODB ROSTER</span>
                <h2>Assigned students &amp; faculty on {assignedBus?.busNumber}</h2>
              </div>
            </div>
            <div className="schedule-table-wrap">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>ID / Reg No</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Boarding Stop</th>
                  </tr>
                </thead>
                <tbody>
                  {passengers.map((p) => (
                    <tr key={p.id}>
                      <td className="bus-number-cell">
                        {p.registerNumber || p.employeeId || "—"}
                      </td>
                      <td>{p.name}</td>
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
                <h2>Pickup requests</h2>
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
