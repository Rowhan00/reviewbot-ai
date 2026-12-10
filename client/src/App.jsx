import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import StatCard from "./components/StatCard.jsx";

function App() {
  return (
    <div className="app">
      <Sidebar />

      <main className="main">
        <Header />

        <section className="welcome">
          <p className="eyebrow">AI POWERED DEVELOPMENT</p>
          <h1>Welcome to ReviewBot AI</h1>
          <p>
            Analyze your code, identify bugs and improve code quality
            with intelligent AI-powered reviews.
          </p>
        </section>

        <section className="stats">
          <StatCard title="Total Reviews" value="--" />
          <StatCard title="Issues Detected" value="--" />
          <StatCard title="Code Quality" value="--" />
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

        <footer>ReviewBot AI · React Frontend</footer>
      </main>
    </div>
  );
}

export default App;