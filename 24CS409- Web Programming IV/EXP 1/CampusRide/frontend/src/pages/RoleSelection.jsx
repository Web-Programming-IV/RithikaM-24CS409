import "./RoleSelection.css";

const roles = [
  {
    name: "Student",
    initials: "ST",
    description: "See your bus route, pickup time, and travel updates.",
    color: "role-student",
  },
  {
    name: "Faculty",
    initials: "FA",
    description: "Plan your campus commute and check the daily schedule.",
    color: "role-faculty",
  },
  {
    name: "Driver",
    initials: "DR",
    description: "Review your assigned bus and route information.",
    color: "role-driver",
  },
  {
    name: "Admin",
    initials: "AD",
    description: "View the transport overview and campus service status.",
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
          <span className="section-kicker">WELCOME TO CAMPUSRIDE</span>
          <h1>How will you use CampusRide?</h1>
          <p>Choose your role to see the right transport information.</p>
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
                aria-label={`Continue as ${role.name}`}
              >
                Continue as {role.name.toLowerCase()}
                <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
        <p className="role-note">
          This experiment uses a frontend-only demo login. No account is created.
        </p>
      </div>
    </section>
  );
}

export default RoleSelection;
