import "./Welcome.css";

const features = [
  {
    number: "01",
    title: "Live Route & Stop Tracking",
    description:
      "Inspect your assigned bus, stop sequence, estimated arrival time, and interactive campus route map.",
  },
  {
    number: "02",
    title: "Real-Time Commute Alerts",
    description:
      "Stay informed with trip-start updates, delay warnings, route changes, and replacement bus notices.",
  },
  {
    number: "03",
    title: "Four Dedicated Portals",
    description:
      "Purpose-built workflows for Students, Faculty, Drivers, and Transport Administrators in one system.",
  },
];

const roleCards = [
  {
    role: "Student",
    tag: "ST",
    summary: "Track assigned buses, send pickup or absence alerts, notify class advisors on delays, and submit complaints.",
  },
  {
    role: "Faculty",
    tag: "FA",
    summary: "Monitor shuttle schedules, view route stops on the map, receive delay alerts, and send transport messages.",
  },
  {
    role: "Driver",
    tag: "DR",
    summary: "Manage trip start/end status, view allocated passengers, receive pickup/absence notices, and broadcast alerts.",
  },
  {
    role: "Admin",
    tag: "AD",
    summary: "Add, edit, and delete buses in MongoDB, coordinate routes/stops, allocate passengers, and review reports.",
  },
];

const steps = [
  ["01", "Select your campus role", "Pick Student, Faculty, Driver, or Admin to load the tailored workspace."],
  ["02", "Connect with live fleet data", "CampusRide fetches real bus schedules directly from the Express & MongoDB API."],
  ["03", "Track & manage journeys", "Explore route maps, passenger lists, alerts, and admin fleet tools."],
];

function Welcome({ apiState, apiMessage, onGetStarted, onQuickRole }) {
  return (
    <div className="welcome-page">
      <section className="welcome-hero section-wrap">
        <div className="welcome-copy">
          <span className="welcome-eyebrow">
            <span className="eyebrow-dot" />
            CAMPUS TRANSPORT, CONNECTED
          </span>
          <h1>
            Your campus
            <br />
            ride, <span>in sync.</span>
          </h1>
          <p className="welcome-lede">
            Track college buses, coordinate routes and passenger stops, and keep
            students, faculty, drivers, and administrators aligned every day.
          </p>
          <div className="welcome-actions">
            <button className="button button-primary" type="button" onClick={onGetStarted}>
              Choose Role &amp; Explore <span aria-hidden="true">→</span>
            </button>
            <button
              className="text-button"
              type="button"
              onClick={() =>
                document.getElementById("roles-preview")?.scrollIntoView({ behavior: "smooth" })
              }
            >
              View 4 Dashboards <span aria-hidden="true">↓</span>
            </button>
          </div>
          <div className="welcome-proof">
            <span className="proof-avatar proof-blue">S</span>
            <span className="proof-avatar proof-gold">F</span>
            <span className="proof-avatar proof-green">D</span>
            <span className="proof-avatar proof-navy">A</span>
            <span className="proof-caption">
              Unified React interface for Student, Faculty, Driver &amp; Admin
            </span>
          </div>
        </div>

        <div className="welcome-visual" aria-label="Campus bus route preview">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="floating-label floating-label-top">
            <span className="live-dot" /> ROUTE CR-08 · ACTIVE
          </div>
          <div className="bus-illustration">
            <div className="bus-window-row">
              <span />
              <span />
              <span />
            </div>
            <div className="bus-front">
              <span className="bus-destination">MAIN CAMPUS</span>
              <span className="bus-headlight" />
            </div>
            <div className="bus-wheels">
              <span />
              <span />
            </div>
          </div>
          <div className="route-preview-card">
            <div className="preview-heading">
              <div>
                <span className="preview-label">NEXT ARRIVAL</span>
                <strong>Main Campus Gate</strong>
              </div>
              <span className="preview-time">08:15</span>
            </div>
            <div className="preview-route">
              <span className="preview-station station-active" />
              <span className="preview-track" />
              <span className="preview-station station-end" />
              <span className="preview-stop-name">City Centre</span>
              <span className="preview-stop-name preview-stop-end">Main Campus</span>
            </div>
            <div className="preview-status">
              <span className="status-indicator" />
              Sample preview · Live schedule inside dashboard
            </div>
          </div>
          <div className="floating-label floating-label-bottom">ETA · 11 MIN</div>
        </div>
      </section>

      <section className="api-strip section-wrap" aria-live="polite">
        <span className={`api-indicator api-${apiState}`} />
        <span className="api-strip-label">API Connection</span>
        <span className="api-strip-message">{apiMessage}</span>
        <span className={`api-badge api-badge-${apiState}`}>
          {apiState === "checking"
            ? "Checking"
            : apiState === "connected"
              ? "API + DB online"
              : apiState === "degraded"
                ? "Database offline"
                : "API offline"}
        </span>
      </section>

      <section className="about-section section-wrap" id="about">
        <div className="section-heading">
          <span className="section-kicker">ABOUT CAMPUSRIDE</span>
          <h2>Getting around campus should feel predictable.</h2>
        </div>
        <p className="about-copy">
          CampusRide brings bus allocations, route maps, arrival estimates,
          driver trip controls, and administrative fleet tools into one responsive
          React web application backed by Express and MongoDB.
        </p>
      </section>

      <section className="features-section" id="features">
        <div className="section-wrap">
          <div className="section-heading section-heading-centered">
            <span className="section-kicker">MADE FOR YOUR COMMUTE</span>
            <h2>Everything your campus fleet needs.</h2>
            <p>Reusable React components designed for clarity across desktop and mobile.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.number}>
                <span className="feature-number">{feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="roles-showcase section-wrap" id="roles-preview">
        <div className="section-heading">
          <span className="section-kicker">ROLE-BASED WORKSPACES</span>
          <h2>Four tailored dashboards.</h2>
        </div>
        <div className="roles-showcase-grid">
          {roleCards.map((item) => (
            <article className="showcase-card" key={item.role}>
              <span className="showcase-badge">{item.tag}</span>
              <h3>{item.role} Portal</h3>
              <p>{item.summary}</p>
              <button
                type="button"
                className="text-button"
                onClick={() => onQuickRole(item.role)}
              >
                Sign in as {item.role} <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="steps-section section-wrap" id="how-it-works">
        <div className="section-heading">
          <span className="section-kicker">HOW IT WORKS</span>
          <h2>Three steps to your ride.</h2>
        </div>
        <div className="steps-grid">
          {steps.map(([number, title, description]) => (
            <article className="step-card" key={number}>
              <span className="step-number">{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="welcome-cta section-wrap">
        <div>
          <span className="section-kicker">READY TO EXPLORE?</span>
          <h2>Launch the CampusRide portal.</h2>
        </div>
        <button className="button button-light" type="button" onClick={onGetStarted}>
          Choose your role <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  );
}

export default Welcome;
