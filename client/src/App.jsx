
function App() {
  return (
    <div className="app">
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

      <main className="main">
        <header className="topbar">
          <h3>Dashboard</h3>
          <div className="profile">G</div>
        </header>

        <section className="welcome">
          <p className="eyebrow">AI POWERED DEVELOPMENT</p>
          <h1>Welcome to ReviewBot AI</h1>
          <p>
            Analyze your code, identify bugs and improve code quality
            with intelligent AI-powered reviews.
          </p>
        </section>

        <section className="stats">
          <div className="card">
            <span>Total Reviews</span>
            <h2>--</h2>
          </div>

          <div className="card">
            <span>Issues Detected</span>
            <h2>--</h2>
          </div>

          <div className="card">
            <span>Code Quality</span>
            <h2>--</h2>
          </div>
        </section>

        <section className="review-panel" id="review">
          <h2>Start Your Code Review</h2>
          <p>
            Your React workspace is ready. Code review functionality
            will be connected to the existing backend in a later commit.
          </p>

          <div className="code-placeholder">
            <span>JavaScript</span>
            <pre>{`function example() {
  console.log("Hello ReviewBot AI");
}`}</pre>
          </div>

          <button disabled>Review Code (Coming Soon)</button>
        </section>

        <footer>
          ReviewBot AI · React Frontend
        </footer>
      </main>
    </div>
  );
}

export default App;
