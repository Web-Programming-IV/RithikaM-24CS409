function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="empty-state-box">
      <strong>{title}</strong>
      <p>{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
