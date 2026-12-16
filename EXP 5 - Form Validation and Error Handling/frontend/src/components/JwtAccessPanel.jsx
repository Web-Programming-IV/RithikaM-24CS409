import { useState } from "react";
import FeedbackBanner from "./FeedbackBanner.jsx";
import { apiRequest, getStoredToken } from "../utils/apiClient.js";

function JwtAccessPanel({ user, onUnauthorized }) {
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const token = getStoredToken();
  const maskedToken = token
    ? `${token.slice(0, 26)}...${token.slice(-14)}`
    : "No token";

  async function testProtectedEndpoint(endpoint) {
    setTesting(true);
    setTestResult(null);
    try {
      const data = await apiRequest(endpoint, {}, onUnauthorized);
      setTestResult({
        type: "success",
        message: `200 OK (${endpoint}): ${data.message || `Verified ${data.user?.email}`}`,
      });
    } catch (error) {
      setTestResult({
        type: "error",
        message: `${error.status || "Error"} (${endpoint}): ${error.message}`,
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <section className="dashboard-panel profile-panel" style={{ marginTop: "18px" }}>
      <div className="panel-heading">
        <div>
          <span className="dashboard-eyebrow">JWT SESSION &amp; RBAC</span>
          <h2>Protected Route Verification</h2>
        </div>
      </div>
      <dl className="profile-meta">
        <div>
          <dt>Active Bearer Token</dt>
          <dd className="mono-id">{maskedToken}</dd>
        </div>
        <div>
          <dt>Authorized Role</dt>
          <dd>{user.role}</dd>
        </div>
      </dl>
      <div className="trip-buttons" style={{ marginTop: "14px" }}>
        <button
          type="button"
          className="button button-secondary button-small"
          disabled={testing}
          onClick={() => testProtectedEndpoint(`/api/protected/${user.role.toLowerCase()}`)}
        >
          Test /{user.role.toLowerCase()} Route
        </button>
        <button
          type="button"
          className="button button-secondary button-small"
          disabled={testing}
          onClick={() => testProtectedEndpoint("/api/protected/admin")}
        >
          Test /admin Route (RBAC)
        </button>
      </div>
      {testResult && (
        <div style={{ marginTop: "12px" }}>
          <FeedbackBanner type={testResult.type} message={testResult.message} />
        </div>
      )}
    </section>
  );
}

export default JwtAccessPanel;
