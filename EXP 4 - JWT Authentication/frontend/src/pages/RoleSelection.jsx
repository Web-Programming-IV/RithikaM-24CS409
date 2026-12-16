import "./RoleSelection.css";

const roles = [
  {
    name: "Student",
    initials: "ST",
    description: "Register or sign in with your Student account to track your assigned bus.",
    color: "role-student",
  },
  {
    name: "Faculty",
    initials: "FA",
    description: "Sign in with JWT authentication to access the Faculty transport desk.",
    color: "role-faculty",
  },
  {
    name: "Driver",
    initials: "DR",
    description: "Authenticate securely as a Driver to access route and passenger operations.",
    color: "role-driver",
  },
  {
    name: "Admin",
    initials: "AD",
    description: "Sign in as Admin to manage protected bus fleet endpoints in MongoDB.",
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
          <span className="section-kicker">JWT ROLE ACCESS</span>
          <h1>Select your CampusRide role</h1>
          <p>Choose your role to register a new account or sign in with a verified JWT session.</p>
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
                Sign in / Register as {role.name} <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
        <p className="role-note">
          Passwords are hashed with bcryptjs and sessions are protected by signed JSON Web Tokens.
        </p>
      </div>
    </section>
  );
}

export default RoleSelection;
