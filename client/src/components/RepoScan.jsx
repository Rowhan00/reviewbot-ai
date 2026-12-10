
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import Sidebar from "./Sidebar";
import Header from "./Header";

function RepoScan({ health, user, onLogout }) {
  const [repoUrl, setRepoUrl] = useState("");
  const [scan, setScan] = useState(null);
  const [scans, setScans] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const loadScans = useCallback(async () => {
    try {
      const result = await api("/scans");
      setScans(result.items || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const openScan = useCallback(async (id) => {
    try {
      setError("");
      const result = await api(`/scans/${id}`);
      setScan(result);
      setSelectedFile(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  useEffect(() => {
    if (!scan?._id || scan.state !== "running") return;

    const timer = setInterval(() => {
      openScan(scan._id);
    }, 2000);

    return () => clearInterval(timer);
  }, [scan?._id, scan?.state, openScan]);

  async function startScan(event) {
    event.preventDefault();

    if (!repoUrl.trim()) return;

    setLoading(true);
    setError("");
    setScan(null);

    try {
      const result = await api("/scans", {
        method: "POST",
        body: { repoUrl: repoUrl.trim() },
      });

      setScan(result);
      setSelectedFile(null);
      await loadScans();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function downloadPdf() {
    if (!scan?._id) return;

    setDownloading(true);
    setError("");

    try {
      const token = localStorage.getItem("rb_token");

      const response = await fetch(`/api/scans/${scan._id}/pdf`, {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not download PDF.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `reviewbot-scan-${scan.owner}-${scan.repo}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  function resetScan() {
    setScan(null);
    setSelectedFile(null);
    setError("");
    loadScans();
  }

  const files = scan?.files || [];
  const totals = scan?.totals || {
    error: 0,
    warning: 0,
    suggestion: 0,
  };

  const sortedFiles = [...files].sort(
    (a, b) => a.score - b.score
  );

  const progress = scan?.progress?.total
    ? Math.round(
        (scan.progress.done / scan.progress.total) * 100
      )
    : 0;

  return (
    <div className="app grain">
      <Sidebar
        health={health}
        user={user}
        onLogout={onLogout}
      />

      <main className="main">
        <Header />

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="crumb">Workspace / Repo scan</div>
              <h1>Repository Scan</h1>
              <p>Review every supported source file in a public GitHub repository.</p>
            </div>
          </div>

          {error && (
            <div className="banner">
              {error}
            </div>
          )}

          {!scan && (
            <>
              <section className="panel">
                <div className="panel-head">
                  <h2>Scan a GitHub repository</h2>
                  <span className="label">Public repositories</span>
                </div>

                <form onSubmit={startScan} className="scan-form">
                  <input
                    className="input"
                    type="url"
                    placeholder="https://github.com/owner/repository"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    required
                  />

                  <button
                    className="btn btn-cream"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Starting scan..." : "Scan repository"}
                  </button>
                </form>

                <div className="examples">
                  Try:
                  {[
                    "https://github.com/expressjs/cors",
                    "https://github.com/jonschlinkert/is-odd",
                    "https://github.com/sindresorhus/slugify",
                  ].map((url) => (
                    <button
                      type="button"
                      key={url}
                      onClick={() => setRepoUrl(url)}
                    >
                      {url.split("/").slice(-2).join("/")}
                    </button>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>Previous scans</h2>
                  <button
                    className="btn btn-line btn-sm"
                    onClick={loadScans}
                  >
                    Refresh
                  </button>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Repository</th>
                        <th>Branch</th>
                        <th>Status</th>
                        <th>Score</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {scans.length === 0 ? (
                        <tr>
                          <td colSpan="5">
                            <div className="empty">
                              <strong>No scans yet</strong>
                              Start by entering a GitHub repository above.
                            </div>
                          </td>
                        </tr>
                      ) : (
                        scans.map((item) => (
                          <tr key={item._id}>
                            <td className="code">
                              {item.owner}/{item.repo}
                            </td>
                            <td>{item.branch}</td>
                            <td>
                              <span className="badge warning">
                                {item.state}
                              </span>
                            </td>
                            <td>{item.state === "done" ? item.score : "—"}</td>
                            <td>
                              <button
                                className="btn btn-line btn-sm"
                                onClick={() => openScan(item._id)}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {scan && (
            <>
              <div className="row scan-actions">
                <button className="btn btn-line" onClick={resetScan}>
                  Back to scans
                </button>

                {scan.state === "done" && (
                  <>
                    <a
                      className="btn btn-line"
                      href={scan.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open on GitHub
                    </a>

                    <button
                      className="btn btn-cream"
                      onClick={downloadPdf}
                      disabled={downloading}
                    >
                      {downloading ? "Downloading..." : "Download PDF"}
                    </button>
                  </>
                )}
              </div>

              <section className="panel">
                <div className="panel-head">
                  <h2>{scan.owner}/{scan.repo}</h2>
                  <span className="label">{scan.branch}</span>
                </div>

                {scan.state === "running" && (
                  <div className="panel-body">
                    <h3>Scanning repository...</h3>
                    <p className="muted">
                      {scan.progress?.done || 0} of {scan.progress?.total || 0} files reviewed
                    </p>

                    <div className="progress">
                      <span style={{ width: `${progress}%` }} />
                    </div>

                    <p>{progress}% completed</p>
                  </div>
                )}

                {scan.state === "failed" && (
                  <div className="panel-body">
                    <strong>Scan failed</strong>
                    <p>{scan.error || "An unexpected error occurred."}</p>
                  </div>
                )}

                {scan.state === "done" && (
                  <div className="panel-body">
                    <div className="stats">
                      <div>
                        <span className="label">Average score</span>
                        <h2>{scan.score}/100</h2>
                      </div>

                      <div>
                        <span className="label">Files reviewed</span>
                        <h2>{files.length}</h2>
                      </div>

                      <div>
                        <span className="label">Files skipped</span>
                        <h2>{scan.skipped || 0}</h2>
                      </div>
                    </div>

                    <div className="counts">
                      <div>
                        <span className="badge error">Errors</span>
                        <b>{totals.error}</b>
                      </div>
                      <div>
                        <span className="badge warning">Warnings</span>
                        <b>{totals.warning}</b>
                      </div>
                      <div>
                        <span className="badge suggestion">Suggestions</span>
                        <b>{totals.suggestion}</b>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {scan.state === "done" && (
                <section className="panel">
                  <div className="panel-head">
                    <h2>Reviewed files</h2>
                    <span className="label">{files.length} files</span>
                  </div>

                  <div className="scan-layout">
                    <div className="files">
                      {sortedFiles.map((file) => (
                        <button
                          type="button"
                          className={`file ${selectedFile?.path === file.path ? "active" : ""}`}
                          key={file.path}
                          onClick={() => setSelectedFile(file)}
                        >
                          <span className="path">{file.path}</span>
                          <span className={`s ${file.status}`}>
                            {file.score}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="file-detail">
                      {selectedFile ? (
                        <>
                          <h3>{selectedFile.path}</h3>
                          <p className="summary">{selectedFile.summary}</p>

                          <p className="muted">
                            {selectedFile.language} · {selectedFile.lines} lines · Score: {selectedFile.score}
                          </p>

                          {selectedFile.issues?.length ? (
                            selectedFile.issues.map((issue, index) => (
                              <div className="issue" key={index}>
                                <div className="row">
                                  <span className={`badge ${issue.severity}`}>
                                    {issue.severity}
                                  </span>
                                  {issue.line && (
                                    <span className="label">
                                      Line {issue.line}
                                    </span>
                                  )}
                                </div>

                                <h4>{issue.title}</h4>
                                <p>{issue.description}</p>

                                {issue.suggestion && (
                                  <p><strong>Suggestion:</strong> {issue.suggestion}</p>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className="empty">
                              <strong>No issues found</strong>
                              This file passed the review.
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="empty">
                          <strong>Select a file</strong>
                          Choose a reviewed file to see its issues.
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default RepoScan;
