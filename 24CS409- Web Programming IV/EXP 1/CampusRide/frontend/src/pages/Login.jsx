import { useState } from "react";
import "./Login.css";

function Login({ role, onBack, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    onLogin(email.trim());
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
            <span className="section-kicker">YOUR CAMPUS, CONNECTED</span>
            <h2>A smoother commute begins with a plan.</h2>
            <p>
              Sign in to view the transport information prepared for your
              campus role.
            </p>
          </div>
          <span className="login-side-footer">CampusRide · Experiment 1</span>
        </div>

        <div className="login-form-panel">
          <span className="section-kicker">DEMO SIGN IN</span>
          <h1>Welcome back</h1>
          <p className="login-intro">
            Continue as <strong>{role || "CampusRide user"}</strong>
          </p>
          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <div className="password-label-row">
              <label htmlFor="password">Password</label>
              <span>Demo only</span>
            </div>
            <div className="password-input-wrap">
              <input
                id="password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter any password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setPasswordVisible((visible) => !visible)}
                aria-label={passwordVisible ? "Hide password" : "Show password"}
              >
                {passwordVisible ? "Hide" : "Show"}
              </button>
            </div>

            <p className="demo-notice">
              Demonstration only: credentials are not sent to the server and
              this is not secure authentication.
            </p>
            <button className="button button-primary login-submit" type="submit">
              Continue to dashboard <span aria-hidden="true">→</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Login;
