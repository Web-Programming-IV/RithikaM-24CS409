import { useState } from "react";
import FeedbackBanner from "../components/FeedbackBanner.jsx";
import { apiRequest } from "../utils/apiClient.js";
import "./Login.css";

function Login({ role, initialNotice, onBack, onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [assignedBusNumber, setAssignedBusNumber] = useState("CR-08");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialNotice || "");

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name, email, password, role, assignedBusNumber }
          : { email, password, role };

      const result = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      onAuthenticated(result.token, result.user);
    } catch (authError) {
      setError(authError.message);
    } finally {
      setLoading(false);
    }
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
            <span className="section-kicker">JWT AUTHENTICATION</span>
            <h2>{role} Portal</h2>
            <p>
              Register or sign in with your {role.toLowerCase()} credentials.
              Your password is encrypted with bcryptjs and verified via a signed JWT token.
            </p>
            <div className="seed-hint-box">
              <strong>Seeded test account ({role}):</strong>
              <span>{role.toLowerCase()}@campusride.edu</span>
              <span>Password123!</span>
            </div>
          </div>
          <span className="login-side-footer">CampusRide · Experiment 4</span>
        </div>

        <div className="login-form-panel">
          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "auth-tab-active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "auth-tab-active" : ""}`}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          <h1>{mode === "register" ? `Register as ${role}` : `Sign in as ${role}`}</h1>
          <p className="login-intro">
            Protected by Express JWT middleware &amp; MongoDB User collection
          </p>

          {error && (
            <div style={{ marginBottom: "14px" }}>
              <FeedbackBanner type="error" message={error} onDismiss={() => setError("")} />
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <>
                <label htmlFor="authName">Full name</label>
                <input
                  id="authName"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </>
            )}

            <label htmlFor="authEmail">Email address</label>
            <input
              id="authEmail"
              type="email"
              placeholder={`${role.toLowerCase()}@campusride.edu`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="password-label-row">
              <label htmlFor="authPassword">Password</label>
              <span>Min 6 characters</span>
            </div>
            <div className="password-input-wrap">
              <input
                id="authPassword"
                type={passwordVisible ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            {mode === "register" && (
              <>
                <label htmlFor="authBus">Assigned bus number</label>
                <select
                  id="authBus"
                  value={assignedBusNumber}
                  onChange={(e) => setAssignedBusNumber(e.target.value)}
                >
                  <option value="CR-08">CR-08 (City Centre — Main Campus)</option>
                  <option value="CR-12">CR-12 (North Park — Main Campus)</option>
                  <option value="CR-03">CR-03 (Lake Road — Main Campus)</option>
                </select>
              </>
            )}

            <button
              className="button button-primary login-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Verifying with server..."
                : mode === "register"
                  ? `Register & Open ${role} Dashboard`
                  : `Sign In to ${role} Dashboard`}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Login;
