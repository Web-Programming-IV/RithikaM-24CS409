import { useEffect, useState } from "react";
import FeedbackBanner from "../components/FeedbackBanner.jsx";
import { apiRequest } from "../utils/apiClient.js";
import { ALLOWED_ROLES, validateAuthForm } from "../utils/validators.js";
import "./Login.css";

function Login({ role, initialNotice, onBack, onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [values, setValues] = useState({
    name: "",
    registerNumber: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: role || "",
    assignedBusNumber: "CR-08",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(initialNotice || "");
  const [successMessage, setSuccessMessage] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setValues((prev) => ({ ...prev, role: role || prev.role }));
  }, [role]);

  function updateField(field, nextValue) {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
    setServerError("");
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setServerError("");
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const validationErrors = validateAuthForm(mode, values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setServerError("Please fix the highlighted form validation errors.");
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setServerError("");
    setSuccessMessage("");

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? {
              name: values.name.trim(),
              registerNumber: values.registerNumber.trim().toUpperCase(),
              email: values.email.trim(),
              password: values.password,
              role: values.role,
              assignedBusNumber: values.assignedBusNumber,
            }
          : {
              email: values.email.trim(),
              password: values.password,
              role: values.role,
            };

      const result = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccessMessage(
        result.message ||
          (mode === "register"
            ? "Account created! Loading dashboard..."
            : "Signed in! Redirecting..."),
      );

      setTimeout(() => {
        onAuthenticated(result.token, result.user);
      }, 300);
    } catch (authError) {
      setServerError(authError.message);
      if (authError.fieldErrors) {
        setFieldErrors(authError.fieldErrors);
      }
    } finally {
      setSubmitting(false);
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
            <span className="section-kicker">FULL-STACK PORTAL</span>
            <h2>{values.role || "CampusRide"} Portal</h2>
            <p>
              Sign in with your CampusRide account to manage bus attendance,
              daily travel notices, faculty leave requests, and live trip status
              backed by MongoDB.
            </p>
            <div className="seed-hint-box">
              <strong>Seeded account ({values.role || "Student"}):</strong>
              <span>{(values.role || "Student").toLowerCase()}@campusride.edu</span>
              <span>Password123!</span>
            </div>
          </div>
          <span className="login-side-footer">CampusRide · Experiment 7</span>
        </div>

        <div className="login-form-panel">
          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "auth-tab-active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "auth-tab-active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Register
            </button>
          </div>

          <h1>{mode === "register" ? "Create CampusRide account" : "Sign in to CampusRide"}</h1>
          <p className="login-intro">
            Connected to Express REST API &amp; MongoDB database
          </p>

          {serverError && (
            <div style={{ marginBottom: "14px" }}>
              <FeedbackBanner
                type="error"
                message={serverError}
                onDismiss={() => setServerError("")}
              />
            </div>
          )}

          {successMessage && (
            <div style={{ marginBottom: "14px" }}>
              <FeedbackBanner type="success" message={successMessage} />
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="authRole">Campus role</label>
            <select
              id="authRole"
              className={fieldErrors.role ? "input-invalid" : ""}
              value={values.role}
              onChange={(e) => updateField("role", e.target.value)}
            >
              <option value="">-- Select a role --</option>
              {ALLOWED_ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.role && <span className="field-error">{fieldErrors.role}</span>}

            {mode === "register" && (
              <>
                <label htmlFor="authName">Full name</label>
                <input
                  id="authName"
                  type="text"
                  className={fieldErrors.name ? "input-invalid" : ""}
                  placeholder="Enter your full name"
                  value={values.name}
                  onChange={(e) => updateField("name", e.target.value)}
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}

                {values.role === "Student" && (
                  <>
                    <label htmlFor="authRegNo">Register number</label>
                    <input
                      id="authRegNo"
                      type="text"
                      className={fieldErrors.registerNumber ? "input-invalid" : ""}
                      placeholder="e.g. 24CS409"
                      value={values.registerNumber}
                      onChange={(e) => updateField("registerNumber", e.target.value)}
                    />
                    {fieldErrors.registerNumber && (
                      <span className="field-error">{fieldErrors.registerNumber}</span>
                    )}
                  </>
                )}
              </>
            )}

            <label htmlFor="authEmail">College email address</label>
            <input
              id="authEmail"
              type="email"
              className={fieldErrors.email ? "input-invalid" : ""}
              placeholder="name@campusride.edu"
              value={values.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}

            <div className="password-label-row">
              <label htmlFor="authPassword">Password</label>
              <span>Minimum 6 characters</span>
            </div>
            <div className="password-input-wrap">
              <input
                id="authPassword"
                type={passwordVisible ? "text" : "password"}
                className={fieldErrors.password ? "input-invalid" : ""}
                placeholder="Enter password"
                value={values.password}
                onChange={(e) => updateField("password", e.target.value)}
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setPasswordVisible((v) => !v)}
              >
                {passwordVisible ? "Hide" : "Show"}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="field-error">{fieldErrors.password}</span>
            )}

            {mode === "register" && (
              <>
                <label htmlFor="authConfirmPassword">Confirm password</label>
                <input
                  id="authConfirmPassword"
                  type={passwordVisible ? "text" : "password"}
                  className={fieldErrors.confirmPassword ? "input-invalid" : ""}
                  placeholder="Re-enter password"
                  value={values.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
                />
                {fieldErrors.confirmPassword && (
                  <span className="field-error">{fieldErrors.confirmPassword}</span>
                )}

                <label htmlFor="authBus">Assigned bus</label>
                <select
                  id="authBus"
                  value={values.assignedBusNumber}
                  onChange={(e) => updateField("assignedBusNumber", e.target.value)}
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
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-dot" aria-hidden="true" />
                  Connecting...
                </>
              ) : mode === "register" ? (
                "Validate & Register"
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default Login;
