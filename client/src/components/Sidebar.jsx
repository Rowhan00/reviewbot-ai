
const LEGACY_APP = "http://localhost:3000";

function Sidebar({ health, user, onLogout }) {
  const databaseOnline = health?.database === "connected";

  return (
    <aside className="sidebar">
      <a className="logo" href="/">
        <svg viewBox="0 0 20 20">
          <path
            d="M10 1v18M1 10h18M3.6 3.6l12.8 12.8M16.4 3.6L3.6 16.4"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
        ReviewBot
      </a>

      <nav className="nav-group">
        <div className="label">Workspace</div>
        <a className="nav-item active" href="/">▦ <span>Dashboard</span></a>
        <a className="nav-item" href={`${LEGACY_APP}/review.html`}>⌘ <span>Review code</span></a>
        <a className="nav-item" href={`${LEGACY_APP}/scan.html`}>⑂ <span>Repo scan</span></a>
      </nav>

      <nav className="nav-group">
        <div className="label">Insights</div>
        <a className="nav-item" href={`${LEGACY_APP}/history.html`}>◷ <span>History</span></a>
        <a className="nav-item" href={`${LEGACY_APP}/analytics.html`}>▥ <span>Analytics</span></a>
      </nav>

      <div className="side-foot">
        <div className="side-status">
          <div>
            <span className={`dot ${databaseOnline ? "ok" : "warn"}`}></span>
            {health?.database === "connected"
              ? "MongoDB connected"
              : "Database offline"}
          </div>

          <div>
            <span className={`dot ${health?.engine === "gemini" ? "ok" : "warn"}`}></span>
            {health?.engine === "gemini"
              ? "Gemini AI active"
              : "Rule engine"}
          </div>
        </div>

        <div className="side-user">
          <div className="avatar">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>

          <div className="who">
            <div className="name">{user?.name || "User"}</div>
            <div className="email">{user?.email || ""}</div>
          </div>

          <button
            className="logout"
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
          >
            ↗
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
