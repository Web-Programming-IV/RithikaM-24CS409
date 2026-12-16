import { useMemo, useState } from "react";
import EmptyState from "./EmptyState.jsx";
import FeedbackBanner from "./FeedbackBanner.jsx";
import StatusBadge from "./StatusBadge.jsx";

function BusSchedulePanel({
  buses,
  loading,
  error,
  selectedBusId,
  onSelectBus,
  onRetry,
  title = "Live bus schedule",
  eyebrow = "MONGODB FLEET DATA",
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredBuses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return buses.filter((bus) => {
      const matchesStatus =
        statusFilter === "All" ||
        (bus.status || "").toLowerCase() === statusFilter.toLowerCase();
      const matchesSearch =
        !query ||
        bus.busNumber?.toLowerCase().includes(query) ||
        bus.route?.toLowerCase().includes(query) ||
        bus.nextStop?.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [buses, searchQuery, statusFilter]);

  const activeBus =
    filteredBuses.find((bus) => bus._id === selectedBusId) ||
    filteredBuses[0] ||
    null;

  return (
    <div className="schedule-stack">
      <section className="dashboard-panel full-panel">
        <div className="panel-heading panel-heading-wrap">
          <div>
            <span className="dashboard-eyebrow">{eyebrow}</span>
            <h2>{title}</h2>
          </div>
          <div className="filter-bar">
            <input
              type="search"
              className="filter-input"
              placeholder="Search bus, route, stop..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search buses"
            />
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by bus status"
            >
              <option value="All">All statuses</option>
              <option value="On time">On time</option>
              <option value="Approaching">Approaching</option>
              <option value="Delayed">Delayed</option>
              <option value="Out of service">Out of service</option>
            </select>
          </div>
        </div>

        {loading && (
          <FeedbackBanner type="loading" message="Loading bus schedule from MongoDB..." />
        )}

        {error && (
          <div className="panel-feedback-gap">
            <FeedbackBanner type="error" message={error} />
            {onRetry && (
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={onRetry}
              >
                Retry request
              </button>
            )}
          </div>
        )}

        {!loading && !error && filteredBuses.length === 0 && (
          <EmptyState
            title="No matching buses found"
            description={
              buses.length === 0
                ? "The MongoDB buses collection is currently empty. Add a bus from the Admin Fleet tab or seed sample buses."
                : "Try clearing your search keyword or status filter."
            }
            actionLabel={buses.length > 0 ? "Reset filters" : undefined}
            onAction={
              buses.length > 0
                ? () => {
                    setSearchQuery("");
                    setStatusFilter("All");
                  }
                : undefined
            }
          />
        )}

        {!loading && !error && filteredBuses.length > 0 && (
          <div className="schedule-table-wrap">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>Bus</th>
                  <th>Route</th>
                  <th>Next Stop</th>
                  <th>Departure</th>
                  <th>Arrival</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBuses.map((bus) => (
                  <tr
                    key={bus._id}
                    className={activeBus?._id === bus._id ? "schedule-row-selected" : ""}
                  >
                    <td className="bus-number-cell">{bus.busNumber}</td>
                    <td>{bus.route}</td>
                    <td>{bus.nextStop || "Main Campus"}</td>
                    <td>{bus.departureTime}</td>
                    <td>{bus.arrivalTime}</td>
                    <td>
                      <StatusBadge status={bus.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="details-btn"
                        onClick={() => onSelectBus?.(bus)}
                      >
                        {activeBus?._id === bus._id ? "Selected" : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!loading && !error && activeBus && (
        <section className="dashboard-panel full-panel">
          <div className="panel-heading">
            <div>
              <span className="dashboard-eyebrow">SELECTED BUS SUMMARY</span>
              <h2>
                {activeBus.busNumber} · {activeBus.route}
              </h2>
            </div>
            <StatusBadge status={activeBus.status} />
          </div>
          <div className="bus-details-grid">
            <div>
              <span>Bus number</span>
              <strong>{activeBus.busNumber}</strong>
            </div>
            <div>
              <span>Departure</span>
              <strong>{activeBus.departureTime}</strong>
            </div>
            <div>
              <span>Arrival</span>
              <strong>{activeBus.arrivalTime}</strong>
            </div>
            <div>
              <span>Next stop</span>
              <strong>{activeBus.nextStop || "Main Campus Gate"}</strong>
            </div>
            <div>
              <span>Route corridor</span>
              <strong>{activeBus.route}</strong>
            </div>
            <div>
              <span>Record ID</span>
              <strong className="mono-id">{activeBus._id}</strong>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default BusSchedulePanel;
