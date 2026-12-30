import { useState } from "react";

import ConnectionStatusBadge from "./ConnectionStatusBadge.jsx";

function DashboardLayout({
  role,
  userName,
  userEmail,
  sections,
  activeSection,
  onSelectSection,
  unreadCount = 0,
  onLogout,
  socketStatus = "disconnected",
  lastLiveEvent = "",
  experimentTag = "Experiment 7 · Real-Time WebSockets",
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSelect(key) {
    onSelectSection(key);
    setMobileMenuOpen(false);
  }

  return (
    <div className="dashboard-layout">
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`dashboard-sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-header-row">
          <button
            className="dashboard-brand"
            type="button"
            onClick={() => handleSelect(sections[0].key)}
          >
            <span className="brand-mark" aria-hidden="true">
              CR
            </span>
            <span>CampusRide</span>
          </button>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            ×
          </button>
        </div>

        <div className="sidebar-label">{role.toUpperCase()} WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {sections.map((section) => (
            <button
              className={`sidebar-link ${activeSection === section.key ? "active" : ""}`}
              type="button"
              key={section.key}
              onClick={() => handleSelect(section.key)}
              aria-current={activeSection === section.key ? "page" : undefined}
            >
              <span className="sidebar-icon" aria-hidden="true">
                {section.short}
              </span>
              <span className="sidebar-link-text">{section.label}</span>
              {section.key === "notifications" && unreadCount > 0 && (
                <span className="sidebar-count">{unreadCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-account">
            <span className="profile-avatar profile-avatar-small">
              {(userName || role).slice(0, 1).toUpperCase()}
            </span>
            <span className="sidebar-account-meta">
              <strong>{userName || role}</strong>
              <small>{userEmail || role}</small>
            </span>
          </div>
          <button className="logout-button" type="button" onClick={onLogout}>
            <span aria-hidden="true">↪</span> Log out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open sidebar navigation"
            >
              ☰
            </button>
            <span className="dashboard-topbar-label">CAMPUS TRANSPORT</span>
            <span className="dashboard-role-pill">{role} Dashboard</span>
          </div>
          <div className="topbar-right">
            <ConnectionStatusBadge status={socketStatus} lastEvent={lastLiveEvent} />
            <span className="dashboard-date">{experimentTag}</span>
          </div>
        </header>

        <div className="dashboard-content">{children}</div>
      </div>
    </div>
  );
}

export default DashboardLayout;
