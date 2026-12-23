function MetricCard({ label, value, note, highlight = false }) {
  return (
    <article className={`metric-card ${highlight ? "metric-primary" : ""}`}>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );
}

export default MetricCard;
