import "./RoleSelection.css";

const roles = [
  {
    name: "Student",
    initials: "ST",
    description: "View assigned bus, live route map, ETA, pickup/absence requests, and advisor delay notice.",
    color: "role-student",
  },
  {
    name: "Faculty",
    initials: "FA",
    description: "Track faculty shuttle stops, view schedules, receive delay alerts, and message transport desk.",
    color: "role-faculty",
  },
  {
    name: "Driver",
    initials: "DR",
    description: "Start or end trips, review passenger boarding lists, handle pickup/absence alerts, and send updates.",
    color: "role-driver",
  },
  {
    name: "Admin",
    initials: "AD",
    description: "Manage buses in MongoDB, coordinate routes/stops, allocate passengers, and monitor complaints.",
    color: "role-admin",
  },
];

function RoleSelection({ onSelectRole, onBack }) {
  return (
    <section className="role-page">
      <div className="role-page-inner">
        <button className="back-link" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to home
        </button>
        <div className="role-heading">
          <span className="section-kicker">CAMPUSRIDE PORTAL</span>
          <h1>Choose your CampusRide role</h1>
          <p>Select a user role to preview and interact with its dedicated React dashboard.</p>
        </div>
        <div className="role-grid">
          {roles.map((role) => (
            <article className="role-card" key={role.name}>
              <span className={`role-icon ${role.color}`} aria-hidden="true">
                {role.initials}
              </span>
              <h2>{role.name}</h2>
              <p>{role.description}</p>
              <button
                className="role-continue"
                type="button"
                onClick={() => onSelectRole(role.name)}
              >
                Continue as {role.name} <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
        <p className="role-note">
          Experiment 3 focuses on the interactive React frontend integrated with the Bus REST API.
          JWT authentication is added in Experiment 4.
        </p>
      </div>
    </section>
  );
}

export default RoleSelection;
