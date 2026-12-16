function FeedbackBanner({ type = "info", message, onDismiss }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className={`feedback-banner feedback-${type}`}
      role={type === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        {type === "loading" && <span className="spinner-dot" aria-hidden="true" />}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="feedback-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export default FeedbackBanner;
