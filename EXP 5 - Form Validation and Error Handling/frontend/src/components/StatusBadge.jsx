function StatusBadge({ status }) {
  const normalized = (status || "").toLowerCase();
  const statusClass =
    normalized === "on time" || normalized === "boarded" || normalized === "active"
      ? "status-on-time"
      : normalized === "approaching" || normalized === "boarding"
        ? "status-approaching"
        : normalized === "delayed" || normalized === "pending"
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
