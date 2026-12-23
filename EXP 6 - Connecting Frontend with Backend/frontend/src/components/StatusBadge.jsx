function StatusBadge({ status }) {
  const normalized = (status || "").toLowerCase();
  const statusClass =
    normalized === "on time" ||
    normalized === "boarded" ||
    normalized === "active" ||
    normalized === "present" ||
    normalized === "approved" ||
    normalized === "resolved" ||
    normalized === "departure_confirmed" ||
    normalized === "attendance_submitted"
      ? "status-on-time"
      : normalized === "approaching" ||
          normalized === "boarding" ||
          normalized === "in_progress" ||
          normalized === "reviewed"
        ? "status-approaching"
        : normalized === "delayed" ||
            normalized === "pending" ||
            normalized === "not confirmed" ||
            normalized === "not travelling"
          ? "status-delayed"
          : "status-out-of-service";

  return (
    <span className={`status-label ${statusClass}`}>
      <span className="status-indicator" />
      {status}
    </span>
  );
}

export default StatusBadge;
