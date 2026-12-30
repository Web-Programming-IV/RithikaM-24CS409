function ConnectionStatusBadge({ status = "disconnected", lastEvent = "" }) {
  const labels = {
    connected: "Real-Time Live",
    connecting: "Connecting...",
    reconnecting: "Reconnecting...",
    error: "Socket Error",
    disconnected: "Offline",
  };

  return (
    <div
      className={`ws-status-pill ws-status-${status}`}
      title={lastEvent || labels[status] || "WebSocket status"}
      data-testid="ws-connection-status"
    >
      <span className="ws-status-dot" aria-hidden="true" />
      <span>{labels[status] || "Offline"}</span>
    </div>
  );
}

export default ConnectionStatusBadge;
