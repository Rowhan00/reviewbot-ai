function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-icon">🤖</span>
        <h2>ReviewBot AI</h2>
      </div>

      <p className="nav-heading">MENU</p>

      <nav>
        <a className="active" href="/">🏠 Dashboard</a>
        <a href="#review">💻 Code Review</a>
        <a href="#history">📋 History</a>
        <a href="#analytics">📊 Analytics</a>
      </nav>

      <div className="sidebar-status">
        <span className="status-dot"></span>
        React Frontend Ready
      </div>
    </aside>
  );
}

export default Sidebar;