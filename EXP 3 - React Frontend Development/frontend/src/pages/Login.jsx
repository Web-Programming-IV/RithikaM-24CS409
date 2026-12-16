import { useState } from "react";
import "./Login.css";

const defaultNames = {
  Student: "Rithika M",
  Faculty: "Dr. Priya S",
  Driver: "Karthik Raja",
  Admin: "Transport Admin",
};

function Login({ role, onBack, onLogin }) {
  const [name, setName] = useState(defaultNames[role] || "CampusRide User");
  const [email, setEmail] = useState(`${role.toLowerCase()}@college.edu`);
  const [password, setPassword] = useState("campusride123");
  const [passwordVisible, setPasswordVisible] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    onLogin({
      name: name.trim() || defaultNames[role] || role,
      email: email.trim(),
    });
  }

  return (
    <section className="login-page">
      <div className="login-card">
        <div className="login-card-side">
          <button className="login-back" type="button" onClick={onBack}>
            <span aria-hidden="true">←</span> Change role
          </button>
          <div className="login-side-content">
            <span className="login-side-mark">CR</span>
            <span className="section-kicker">ROLE WORKSPACE</span>
            <h2>{role} Portal</h2>
            <p>
              Enter your display name and campus email to preview the interactive{" "}
              {role.toLowerCase()} dashboard built in React.
            </p>
          </div>
          <span className="login-side-footer">CampusRide · Experiment 3</span>
        </div>

        <div className="login-form-panel">
          <span className="section-kicker">PORTAL ACCESS</span>
          <h1>Sign in as {role}</h1>
          <p className="login-intro">
            Frontend demonstration for <strong>{role}</strong> workflow
          </p>
          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="displayName">Full name</label>
            <input
              id="displayName"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <label htmlFor="email">College email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <div className="password-label-row">
              <label htmlFor="password">Password</label>
              <span>Preview mode</span>
            </div>
            <div className="password-input-wrap">
              <input
                id="password"
                type={passwordVisible ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setPasswordVisible((v) => !v)}
              >
                {passwordVisible ? "Hide" : "Show"}
              </button>
            </div>

            <button className="button button-primary login-submit" type="submit">
              Open {role} Dashboard <span aria-hidden="true">→</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Login;
