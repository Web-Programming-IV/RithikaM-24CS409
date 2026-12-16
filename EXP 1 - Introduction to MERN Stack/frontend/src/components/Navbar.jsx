function Navbar({ currentPage, onNavigate, onScrollTo }) {
  const isWelcome = currentPage === "welcome";

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <button
          className="brand-button"
          type="button"
          onClick={() => onNavigate("welcome")}
          aria-label="CampusRide home"
        >
          <span className="brand-mark" aria-hidden="true">
            CR
          </span>
          <span className="brand-name">CampusRide</span>
        </button>

        {isWelcome && (
          <nav className="main-nav" aria-label="Main navigation">
            <button type="button" onClick={() => onScrollTo("about")}>
              About
            </button>
            <button type="button" onClick={() => onScrollTo("features")}>
              Features
            </button>
            <button type="button" onClick={() => onScrollTo("how-it-works")}>
              How it works
            </button>
          </nav>
        )}

        <button
          className="button button-small button-primary nav-action"
          type="button"
          onClick={() => onNavigate(isWelcome ? "roles" : "welcome")}
        >
          {isWelcome ? "Get started" : "Back to home"}
          <span aria-hidden="true">{isWelcome ? "→" : "↗"}</span>
        </button>
      </div>
    </header>
  );
}

export default Navbar;
