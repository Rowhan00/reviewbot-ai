
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { api } from "../api";
import Sidebar from "./Sidebar";
import Header from "./Header";

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

  return new Date(date).toLocaleDateString("en-IN");
}

async function downloadPdf(path, filename) {
  const token = localStorage.getItem("rb_token");

  const response = await fetch(`/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Could not download the PDF.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function History({ health, user, onLogout }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") === "scans" ? "scans" : "reviews"
  );

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [reviews, setReviews] = useState([]);
  const [scans, setScans] = useState([]);

  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [actionError, setActionError] = useState("");

  function changeTab(tab) {
    setActiveTab(tab);
    setSearchParams(tab === "scans" ? { tab: "scans" } : {});
    setError("");
  }

  useEffect(() => {
    if (activeTab !== "reviews") return;

    let active = true;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "12",
          q: search,
          status,
        });

        const data = await api(`/reviews?${params}`);

        if (!active) return;

        if (page > data.pages) {
          setPage(data.pages);
          return;
        }

        setReviews(data.items || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeTab, page, search, status, refreshKey]);

  useEffect(() => {
    if (activeTab !== "scans") return;

    let active = true;

    async function loadScans() {
      setLoading(true);
      setError("");

      try {
        const data = await api("/scans");
        if (active) setScans(data.items || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadScans();

    return () => {
      active = false;
    };
  }, [activeTab, refreshKey]);

  async function handleDelete(id) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }

    try {
      setActionError("");
      await api(`/reviews/${id}`, { method: "DELETE" });
      setConfirmDeleteId(null);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handleDownload(id) {
    try {
      setActionError("");
      await downloadPdf(
        `/reviews/${id}/pdf`,
        `reviewbot-report-${id}.pdf`
      );
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <div className="app grain">
      <Sidebar health={health} user={user} onLogout={onLogout} />

      <main className="main">
        <Header />

        <div className="content">
          <div className="topbar">
            <div>
              <div className="crumb">Insights / History</div>
              <h1>History</h1>
            </div>

            <div className="topbar-actions">
              <Link className="btn btn-cream" to="/review">
                New review
              </Link>
            </div>
          </div>

          <section className="panel">
            <div className="tabs">
              <button
                className={`tab ${activeTab === "reviews" ? "active" : ""}`}
                onClick={() => changeTab("reviews")}
              >
                Code reviews
              </button>

              <button
                className={`tab ${activeTab === "scans" ? "active" : ""}`}
                onClick={() => changeTab("scans")}
              >
                Repo scans
              </button>
            </div>

            {activeTab === "reviews" && (
              <>
                <div className="toolbar">
                  <input
                    className="input"
                    type="search"
                    placeholder="Search title or code"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />

                  <select
                    className="select"
                    aria-label="Filter by result"
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">All results</option>
                    <option value="error">Errors</option>
                    <option value="warning">Warnings</option>
                    <option value="suggestion">Suggestions</option>
                    <option value="pass">Passed</option>
                  </select>

                  <span className="label" style={{ marginLeft: "auto" }}>
                    {total} {total === 1 ? "review" : "reviews"}
                  </span>
                </div>

                {actionError && (
                  <div className="banner">{actionError}</div>
                )}

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Result</th>
                        <th>Title</th>
                        <th>Language</th>
                        <th className="num">Score</th>
                        <th>Engine</th>
                        <th>When</th>
                        <th></th>
                      </tr>
                    </thead>

                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan="7">Loading reviews...</td>
                        </tr>
                      ) : error ? (
                        <tr>
                          <td colSpan="7">
                            <div className="empty">
                              <strong>Could not load reviews</strong>
                              {error}
                              <button
                                className="btn btn-line btn-sm"
                                onClick={() =>
                                  setRefreshKey((value) => value + 1)
                                }
                              >
                                Retry
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : reviews.length === 0 ? (
                        <tr>
                          <td colSpan="7">
                            <div className="empty">
                              <strong>
                                {search || status
                                  ? "No matches"
                                  : "No reviews yet"}
                              </strong>
                              {search || status ? (
                                "Try a different search or filter."
                              ) : (
                                <Link to="/review">
                                  Review your first snippet
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        reviews.map((review) => (
                          <tr
                            className="link"
                            key={review._id}
                            onClick={(event) => {
                              if (event.target.closest("button")) return;

                              window.location.assign(`/report/${review._id}`);
                            }}
                          >
                            <td>
                              <span className={`badge ${review.status}`}>
                                {review.status}
                              </span>
                            </td>

                            <td className="code">{review.title}</td>
                            <td>
                              <span className="label">
                                {review.language || "Unknown"}
                              </span>
                            </td>
                            <td className="num score-cell">
                              {review.score ?? "—"}
                            </td>
                            <td>{review.engine || "—"}</td>
                            <td className="time">
                              {timeAgo(review.createdAt)}
                            </td>

                            <td className="num">
                              <button
                                className="btn btn-line btn-sm"
                                onClick={() => handleDownload(review._id)}
                              >
                                PDF
                              </button>

                              <button
                                className="btn btn-line btn-sm btn-danger"
                                onClick={() => handleDelete(review._id)}
                              >
                                {confirmDeleteId === review._id
                                  ? "Confirm"
                                  : "Delete"}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="pager">
                  <button
                    className="btn btn-line btn-sm"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    Previous
                  </button>

                  <span>
                    Page {page} of {pages}
                  </span>

                  <button
                    className="btn btn-line btn-sm"
                    disabled={page >= pages || loading}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Next
                  </button>
                </div>
              </>
            )}

            {activeTab === "scans" && (
              <div className="table-wrap">
                {actionError && (
                  <div className="banner">{actionError}</div>
                )}

                <table>
                  <thead>
                    <tr>
                      <th>Repository</th>
                      <th>Branch</th>
                      <th className="num">Score</th>
                      <th className="num">Errors</th>
                      <th className="num">Warnings</th>
                      <th>Status</th>
                      <th>When</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="7">Loading repository scans...</td>
                      </tr>
                    ) : error ? (
                      <tr>
                        <td colSpan="7">
                          <div className="empty">
                            <strong>Could not load scans</strong>
                            {error}
                            <button
                              className="btn btn-line btn-sm"
                              onClick={() =>
                                setRefreshKey((value) => value + 1)
                              }
                            >
                              Retry
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : scans.length === 0 ? (
                      <tr>
                        <td colSpan="7">
                          <div className="empty">
                            <strong>No scans yet</strong>
                            <Link to="/scan">Scan a GitHub repo</Link>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      scans.map((scan) => (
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
                            <span className="label">{scan.branch}</span>
                          </td>

                          <td className="num score-cell">
                            {scan.state === "done" ? scan.score : "—"}
                          </td>

                          <td className="num">
                            {scan.totals?.error || 0}
                          </td>

                          <td className="num">
                            {scan.totals?.warning || 0}
                          </td>

                          <td>
                            {scan.state === "done" ? (
                              <span className="label">
                                {scan.progress?.total || 0} files
                              </span>
                            ) : (
                              <span
                                className={`badge ${
                                  scan.state === "failed" ? "error" : "warning"
                                }`}
                              >
                                {scan.state}
                              </span>
                            )}
                          </td>

                          <td className="time">
                            {timeAgo(scan.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default History;
