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
  TRAVEL_NOTICE_REASONS,
  campusrideService,
  getTodayDate,
} from "../../services/campusrideService.js";
import { apiRequest } from "../../utils/apiClient.js";
import {
  validateCommuteRequestForm,
  validateTravelNoticeForm,
} from "../../utils/validators.js";

const sections = [
  { key: "overview", label: "Overview", short: "OV" },
  { key: "not-travelling", label: "Not Travelling Today", short: "NT" },
  { key: "map", label: "Live Map & Stops", short: "MP" },
  { key: "schedule", label: "Bus Schedule", short: "BS" },
  { key: "actions", label: "Commute Actions", short: "CA" },
  { key: "notifications", label: "Notifications", short: "AL" },
  { key: "profile", label: "Profile", short: "PR" },
];

function StudentDashboard({
  user,
  buses,
  notifications,
  requests,
  assignments,
  socketStatus,
  lastLiveEvent,
  realtimeTick = 0,
  loading,
  error,
  onRetry,
  onRefreshRequests,
  onUnauthorized,
  onLogout,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedBus, setSelectedBus] = useState(null);
  const [travelNotices, setTravelNotices] = useState([]);
  const [myAttendance, setMyAttendance] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);

  const [noticeForm, setNoticeForm] = useState({
    serviceDate: getTodayDate(),
    reason: TRAVEL_NOTICE_REASONS[0],
    message: "",
  });
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [noticeErrors, setNoticeErrors] = useState({});
  const [cancelTarget, setCancelTarget] = useState(null);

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
  const today = getTodayDate();
  const activeReplacement = (assignments || []).find(
    (a) =>
      a.busNumber === (assignedBus?.busNumber || user.assignedBusNumber) &&
      a.status === "ACTIVE" &&
      a.startDate <= today &&
      a.endDate >= today,
  );

  const loadStudentData = useCallback(async () => {
    setNoticesLoading(true);
    try {
      const [noticeList, attendanceList] = await Promise.all([
        campusrideService.getMyTravelNotices(onUnauthorized),
        campusrideService.getMyAttendance(onUnauthorized),
      ]);
      setTravelNotices(Array.isArray(noticeList) ? noticeList : []);
      setMyAttendance(Array.isArray(attendanceList) ? attendanceList : []);
    } catch {
      // Handled gracefully
    } finally {
      setNoticesLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    loadStudentData();
  }, [loadStudentData, realtimeTick]);

  function startEditNotice(notice) {
    setEditingNoticeId(notice._id);
    setNoticeErrors({});
    setNoticeForm({
      serviceDate: notice.serviceDate,
      reason: notice.reason,
      message: notice.message || "",
    });
    setActiveSection("not-travelling");
  }

  async function handleNoticeSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateTravelNoticeForm(noticeForm);
    if (Object.keys(errors).length > 0) {
      setNoticeErrors(errors);
      setFeedback({ type: "error", message: "Please fix the highlighted notice fields." });
      return;
    }

    setSubmitting(true);
    setNoticeErrors({});
    setFeedback({ type: "", message: "" });

    try {
      if (editingNoticeId) {
        const res = await campusrideService.updateTravelNotice(
          editingNoticeId,
          { reason: noticeForm.reason, message: noticeForm.message },
          onUnauthorized,
        );
        setFeedback({ type: "success", message: res.message });
        setEditingNoticeId(null);
      } else {
        const res = await campusrideService.submitTravelNotice(noticeForm, onUnauthorized);
        setFeedback({ type: "success", message: res.message });
      }
      setNoticeForm({
        serviceDate: getTodayDate(),
        reason: TRAVEL_NOTICE_REASONS[0],
        message: "",
      });
      await loadStudentData();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmCancelNotice() {
    if (!cancelTarget || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await campusrideService.cancelTravelNotice(
        cancelTarget._id,
        onUnauthorized,
      );
      setFeedback({ type: "success", message: res.message });
      setCancelTarget(null);
      if (editingNoticeId === cancelTarget._id) {
        setEditingNoticeId(null);
      }
      await loadStudentData();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCommuteSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateCommuteRequestForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback({ type: "error", message: "Please fix the highlighted request form fields." });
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
    } finally {
      setSubmitting(false);
    }
  }

  const latestAttendance = myAttendance[0] || null;

  return (
    <DashboardLayout
      role="Student"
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
        open={Boolean(cancelTarget)}
        title="Cancel Not Travelling Notice"
        message={
          cancelTarget
            ? `Cancel your Not Travelling notice for ${cancelTarget.serviceDate} (${cancelTarget.reason})?`
            : ""
        }
        confirmLabel="Yes, Cancel Notice"
        tone="danger"
        busy={submitting}
        onCancel={() => setCancelTarget(null)}
        onConfirm={confirmCancelNotice}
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

      {activeReplacement && (
        <div className="highlight-banner-card">
          <strong>
            Faculty Replacement Active ({activeReplacement.busNumber}:{" "}
            {activeReplacement.startDate} to {activeReplacement.endDate})
          </strong>
          <p>
            {activeReplacement.replacementFacultyName} is temporarily covering for{" "}
            {activeReplacement.originalFacultyName} during evening boarding.
          </p>
        </div>
      )}

      {activeSection === "overview" && (
        <>
          <div className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">STUDENT TRANSPORT DESK</span>
              <h1>Welcome, {user.name}.</h1>
              <p>
                Reg No: {user.registerNumber || "N/A"} · Bus{" "}
                {assignedBus?.busNumber || user.assignedBusNumber} · Stop:{" "}
                {user.primaryStop || "University Avenue"}
              </p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setActiveSection("not-travelling")}
            >
              Not Travelling Today
            </button>
          </div>

          <div className="dashboard-metrics">
            <MetricCard
              highlight
              label="Assigned bus"
              value={loading ? "..." : assignedBus?.busNumber || "—"}
              note={assignedBus?.route || "Loading from MongoDB"}
            />
            <MetricCard
              label="Latest attendance"
              value={
                latestAttendance ? (
                  <StatusBadge status={latestAttendance.status} />
                ) : (
                  "No trip yet"
                )
              }
              note={
                latestAttendance
                  ? `${latestAttendance.tripType} · ${latestAttendance.serviceDate}`
                  : "Updated when driver/faculty verifies boarding"
              }
            />
            <MetricCard
              label="Live bus status"
              value={assignedBus ? <StatusBadge status={assignedBus.status} /> : "—"}
              note={`Next stop: ${assignedBus?.nextStop || "Main Campus"}`}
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
                  title="No stops configured"
                  description="Route stops from MongoDB will appear once assigned."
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
                  onClick={() => setActiveSection("notifications")}
                >
                  View all →
                </button>
              </div>
              {notifications.length === 0 ? (
                <EmptyState
                  title="No notifications yet"
                  description="Trip start, replacement, and delay notices will appear here."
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

      {activeSection === "not-travelling" && (
        <div className="dashboard-content-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <span className="dashboard-eyebrow">DAILY TRAVEL AVAILABILITY</span>
                <h2>{editingNoticeId ? "Edit Not Travelling Notice" : "Not Travelling Today"}</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleNoticeSubmit} noValidate>
              <label htmlFor="noticeDate">Date</label>
              <input
                id="noticeDate"
                type="date"
                min={today}
                disabled={Boolean(editingNoticeId)}
                className={noticeErrors.serviceDate ? "input-invalid" : ""}
                value={noticeForm.serviceDate}
                onChange={(e) => {
                  setNoticeForm({ ...noticeForm, serviceDate: e.target.value });
                  setNoticeErrors({ ...noticeErrors, serviceDate: undefined });
                }}
              />
              {noticeErrors.serviceDate && (
                <span className="field-error">{noticeErrors.serviceDate}</span>
              )}

              <label htmlFor="noticeReason">Reason</label>
              <select
                id="noticeReason"
                className={noticeErrors.reason ? "input-invalid" : ""}
                value={noticeForm.reason}
                onChange={(e) => {
                  setNoticeForm({ ...noticeForm, reason: e.target.value });
                  setNoticeErrors({ ...noticeErrors, reason: undefined });
                }}
              >
                {TRAVEL_NOTICE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {noticeErrors.reason && (
                <span className="field-error">{noticeErrors.reason}</span>
              )}

              <label htmlFor="noticeMessage">Optional message for driver &amp; faculty</label>
              <textarea
                id="noticeMessage"
                rows="3"
                placeholder="Optional note (e.g., Attending medical appointment today)..."
                value={noticeForm.message}
                onChange={(e) =>
                  setNoticeForm({ ...noticeForm, message: e.target.value })
                }
              />

              <div className="trip-buttons">
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : editingNoticeId
                      ? "Update Notice"
                      : "Submit Not Travelling Notice"}
                </button>
                {editingNoticeId && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      setEditingNoticeId(null);
                      setNoticeForm({
                        serviceDate: today,
                        reason: TRAVEL_NOTICE_REASONS[0],
                        message: "",
                      });
                    }}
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
                <span className="dashboard-eyebrow">MONGODB NOTICE HISTORY</span>
                <h2>Previous notices</h2>
              </div>
              <span className="sample-tag">Visible to Driver &amp; Faculty</span>
            </div>
            {noticesLoading ? (
              <FeedbackBanner type="loading" message="Loading your travel notices..." />
            ) : travelNotices.length === 0 ? (
              <EmptyState
                title="No travel notices submitted"
                description="When you cannot travel on a given date, submit a notice so your driver and faculty are informed."
              />
            ) : (
              <div className="notification-list">
                {travelNotices.map((notice) => (
                  <article className="notification-item" key={notice._id}>
                    <div style={{ flex: 1 }}>
                      <strong>
                        {notice.serviceDate} · {notice.reason}
                      </strong>
                      <p>{notice.message || "No additional message provided."}</p>
                      <span className="notification-time">
                        Bus {notice.busNumber} · Cutoff:{" "}
                        {new Date(notice.cutoffAt).toLocaleTimeString()}
                      </span>
                      {notice.isEditable && (
                        <div className="inline-actions">
                          <button
                            type="button"
                            className="details-btn"
                            onClick={() => startEditNotice(notice)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="details-btn details-btn-danger"
                            onClick={() => setCancelTarget(notice)}
                          >
                            Cancel Notice
                          </button>
                        </div>
                      )}
                    </div>
                    <StatusBadge status={notice.status} />
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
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
            <span className="sample-tag">ETA ~ {assignedBus?.etaMinutes || 12} min</span>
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
                <span className="dashboard-eyebrow">COMMUTE REQUESTS</span>
                <h2>Notify driver, class advisor, or admin</h2>
              </div>
            </div>
            <form className="panel-form" onSubmit={handleCommuteSubmit} noValidate>
              <label htmlFor="studentReqType">Request category</label>
              <select
                id="studentReqType"
                value={formValues.type}
                onChange={(e) => setFormValues({ ...formValues, type: e.target.value })}
              >
                <option>Pickup Request</option>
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
                placeholder="Describe pickup request, bus lateness, or complaint..."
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
                description="Submitted pickup alerts, advisor delays, and complaints appear here."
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
              <h2>Live notifications</h2>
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
                <dt>Register number</dt>
                <dd>{user.registerNumber || "N/A"}</dd>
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
