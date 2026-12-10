
import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { api } from "./api";
import AuthScreen from "./components/AuthScreen";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import StatCard from "./components/StatCard";
import QuickAction from "./components/QuickAction";
import ActivityPanel from "./components/ActivityPanel";
import CodeReview from "./components/CodeReview";
import RepoScan from "./components/RepoScan";
import Analytics from "./components/Analytics";
import History from "./components/History";
import Report from "./components/Report";
import ScanReport from "./components/ScanReport";

function timeAgo(date) {
  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000
  );

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

  return new Date(date).toLocaleDateString("en-IN");
}

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("rb_token")
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rb_user"));
    } catch {
      return null;
    }
  });

  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(false);

  const [analytics, setAnalytics] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [scans, setScans] = useState([]);

  const [loading, setLoading] = useState(Boolean(token));
  const [dataError, setDataError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    api("/health")
      .then((result) => {
        if (active) {
          setHealth(result);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) setHealthError(true);
      });

    if (!token) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setDataError("");

    Promise.all([
      api("/auth/me"),
      api("/analytics?days=30"),
      api("/reviews?limit=6"),
      api("/scans"),
    ])
      .then(([me, analyticsData, reviewData, scanData]) => {
        if (!active) return;

        setUser(me.user);
        localStorage.setItem("rb_user", JSON.stringify(me.user));

        setAnalytics(analyticsData);
        setReviews(reviewData.items || []);
        setScans(scanData.items || []);
      })
      .catch((err) => {
        if (!active) return;

        if (err.status === 401) {
          localStorage.removeItem("rb_token");
          localStorage.removeItem("rb_user");
          setToken(null);
          setUser(null);
        } else {
          setDataError(err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, refreshKey]);

  function handleAuthenticated(newToken, newUser) {
    localStorage.setItem("rb_token", newToken);
    localStorage.setItem("rb_user", JSON.stringify(newUser));

    setUser(newUser);
    setToken(newToken);
  }

  function handleLogout() {
    localStorage.removeItem("rb_token");
    localStorage.removeItem("rb_user");

    setToken(null);
    setUser(null);
    setAnalytics(null);
    setReviews([]);
    setScans([]);
  }

  if (!token) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const overview = analytics?.overview;

  const formatNumber = (value) =>
    Number.isFinite(value) ? value.toLocaleString("en-IN") : "—";

  return (
    <Routes>
      <Route
        path="/"
        element={
          <div className="app grain">
            <Sidebar
              health={health}
              user={user}
              onLogout={handleLogout}
            />

            <main className="main">
              <Header />

              <div className="content">
                {healthError && (
                  <div className="banner">
                    Backend is unavailable. Start the Express server on port 3000.
                  </div>
                )}

                {health?.database === "disconnected" && (
                  <div className="banner">
                    MongoDB is disconnected. Check MONGODB_URI in your backend .env.
                  </div>
                )}

                {health && health.engine !== "gemini" && (
                  <div className="banner">
                    <div>
                      <div className="label">AI reviews are off</div>
                      Reviews are using the built-in rule engine.
                    </div>
                    <a
                      className="btn btn-line btn-sm"
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Get a key
                    </a>
                  </div>
                )}

                {dataError && (
                  <div className="banner">
                    <div>
                      <div className="label">Could not load dashboard data</div>
                      {dataError}
                    </div>
                    <button
                      className="btn btn-line btn-sm"
                      onClick={() => setRefreshKey((key) => key + 1)}
                    >
                      Retry
                    </button>
                  </div>
                )}

                <section className="stats">
                  <StatCard
                    label="Code reviews"
                    value={loading ? "…" : formatNumber(overview?.reviews)}
                  />

                  <StatCard
                    label="Average score"
                    value={loading ? "…" : formatNumber(overview?.avgScore)}
                    suffix="/100"
                  />

                  <StatCard
                    label="Issues found"
                    value={loading ? "…" : formatNumber(overview?.issues)}
                  />

                  <StatCard
                    label="Repos scanned"
                    value={loading ? "…" : formatNumber(overview?.scans)}
                  />

                  <StatCard
                    label="Files scanned"
                    value={loading ? "…" : formatNumber(overview?.filesScanned)}
                  />
                </section>

                <section className="quick">
                  <QuickAction
                    title="Review code"
                    description="Paste a snippet and get line-by-line issues with fixes."
                    href="/review"
                  />

                  <QuickAction
                    title="Scan a repo"
                    description="Review every source file of a public GitHub repository."
                    href="/scan"
                  />

                  <QuickAction
                    title="Analytics"
                    description="See your score trend and the mistakes you repeat most."
                    href="/analytics"
                  />
                </section>

                <section className="grid-2">
                  <ActivityPanel
                    title="Recent reviews"
                    actionText="View all"
                    actionHref="/history"
                  >
                    {loading ? (
                      <tr>
                        <td><div className="skeleton"></div></td>
                      </tr>
                    ) : reviews.length > 0 ? (
                      reviews.map((review) => (
                        <tr
                          className="link"
                          key={review._id}
                          onClick={() =>
                            window.location.assign(`/report/${review._id}`)
                          }
                        >
                          <td>
                            <span className={`badge ${review.status}`}>
                              {review.status}
                            </span>
                          </td>
                          <td className="code">{review.title}</td>
                          <td className="num score-cell">{review.score}</td>
                          <td className="time">{timeAgo(review.createdAt)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td>
                          <div className="empty">
                            <strong>No reviews yet</strong>
                            <a href="/review">
                              Review your first snippet
                            </a>
                          </div>
                        </td>
                      </tr>
                    )}
                  </ActivityPanel>

                  <ActivityPanel
                    title="Recent scans"
                    actionText="View all"
                    actionHref="/history?tab=scans"
                  >
                    {loading ? (
                      <tr>
                        <td><div className="skeleton"></div></td>
                      </tr>
                    ) : scans.length > 0 ? (
                      scans.slice(0, 6).map((scan) => (
                        <tr
                          className="link"
                          key={scan._id}
                          onClick={() =>
                            window.location.assign(`/scan/${scan._id}`)
                          }
                        >
                          <td className="code">
                            {scan.owner}/{scan.repo}
                          </td>
                          <td>
                            {scan.state === "done" ? (
                              <span className="label">
                                {scan.progress?.total || 0} files
                              </span>
                            ) : (
                              <span className="badge warning">
                                {scan.state}
                              </span>
                            )}
                          </td>
                          <td className="num score-cell">
                            {scan.state === "done" ? scan.score : "—"}
                          </td>
                          <td className="time">{timeAgo(scan.createdAt)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td>
                          <div className="empty">
                            <strong>No scans yet</strong>
                            <a href="/scan">
                              Scan a GitHub repo
                            </a>
                          </div>
                        </td>
                      </tr>
                    )}
                  </ActivityPanel>
                </section>
              </div>
            </main>
          </div>
        }
      />

      <Route
        path="/review"
        element={
          <CodeReview
            health={health}
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/scan"
        element={
          <RepoScan
            health={health}
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/scan/:id"
        element={
          <ScanReport
            health={health}
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/analytics"
        element={
          <Analytics
            health={health}
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/history"
        element={
          <History
            health={health}
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/report/:id"
        element={
          <Report
            health={health}
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
