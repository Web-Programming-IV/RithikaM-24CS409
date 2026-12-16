import "./Welcome.css";

const features = [
  {
    number: "01",
    title: "Routes at a glance",
    description:
      "Find your assigned bus, route, pickup points, and the next arrival time in one place.",
  },
  {
    number: "02",
    title: "Clear bus updates",
    description:
      "Check the latest bus status and campus transport notifications before you leave.",
  },
  {
    number: "03",
    title: "One campus platform",
    description:
      "Give students, faculty, drivers, and administrators a view that fits their role.",
  },
];

const steps = [
  ["01", "Choose your role", "Select the account type that describes you."],
  ["02", "Sign in for the demo", "Use an email and password to enter the sample app."],
  ["03", "View your dashboard", "Explore the transport summary and sample schedule."],
];

function Welcome({ apiState, apiMessage, onGetStarted }) {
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
            Know your bus, plan your route, and make every college journey feel
            a little simpler.
          </p>
          <div className="welcome-actions">
            <button className="button button-primary" onClick={onGetStarted}>
              Get started <span aria-hidden="true">→</span>
            </button>
            <button
              className="text-button"
              onClick={() =>
                document
                  .getElementById("about")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Discover CampusRide <span aria-hidden="true">↓</span>
            </button>
          </div>
          <div className="welcome-proof">
            <span className="proof-avatar proof-blue">S</span>
            <span className="proof-avatar proof-gold">F</span>
            <span className="proof-avatar proof-green">D</span>
            <span className="proof-caption">
              A shared view for the whole campus
            </span>
          </div>
        </div>

        <div className="welcome-visual" aria-label="Campus bus route preview">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="floating-label floating-label-top">
            <span className="live-dot" /> CAMPUS ROUTE
          </div>
          <div className="bus-illustration">
            <div className="bus-window-row">
              <span />
              <span />
              <span />
            </div>
            <div className="bus-front">
              <span className="bus-destination">CAMPUS</span>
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
                <strong>College Main Gate</strong>
              </div>
              <span className="preview-time">08:15</span>
            </div>
            <div className="preview-route">
              <span className="preview-station station-active" />
              <span className="preview-track" />
              <span className="preview-station station-end" />
              <span className="preview-stop-name">City Centre</span>
              <span className="preview-stop-name preview-stop-end">
                Main Campus
              </span>
            </div>
            <div className="preview-status">
              <span className="status-indicator" />
              Sample route · On time
            </div>
          </div>
          <div className="floating-label floating-label-bottom">CR · 08</div>
        </div>
      </section>

      <section className="api-strip section-wrap" aria-live="polite">
        <span className={`api-indicator api-${apiState}`} />
        <span className="api-strip-label">Backend connection</span>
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
          <h2>Getting around campus should feel easy.</h2>
        </div>
        <p className="about-copy">
          CampusRide is a college transportation information platform that
          brings routes, bus schedules, and service updates into one clear
          experience. It helps campus communities spend less time guessing and
          more time getting where they need to be.
        </p>
      </section>

      <section className="features-section" id="features">
        <div className="section-wrap">
          <div className="section-heading section-heading-centered">
            <span className="section-kicker">MADE FOR YOUR COMMUTE</span>
            <h2>Useful details. Right when you need them.</h2>
            <p>Everything begins with a simple, shared view of campus transport.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.number}>
                <span className="feature-number">{feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <span className="feature-arrow" aria-hidden="true">
                  ↗
                </span>
              </article>
            ))}
          </div>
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
          <span className="section-kicker">READY TO GET MOVING?</span>
          <h2>Your next campus trip starts here.</h2>
        </div>
        <button className="button button-light" onClick={onGetStarted}>
          Choose your role <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  );
}

export default Welcome;
