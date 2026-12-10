
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { api } from "../api";
import Sidebar from "./Sidebar";
import Header from "./Header";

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

function ScanReport({ health, user, onLogout }) {
  const { id } = useParams();

  const [scan, setScan] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    let timer;

    async function loadScan() {
      try {
        const result = await api(`/scans/${id}`);

        if (!active) return;

        setScan(result);
        setError("");
        setLoading(false);

        if (result.state === "running") {
          timer = setTimeout(loadScan, 2000);
        }
      } catch (err) {
        if (!active) return;

        setError(err.message);
        setLoading(false);
      }
    }

    setLoading(true);
    loadScan();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id]);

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

  const files = scan?.files || [];
  const totals = scan?.totals || {
    error: 0,
    warning: 0,
    suggestion: 0,
  };

  const sortedFiles = [...files].sort(
    (a, b) => a.score - b.score
  );

  const selected = selectedFile
    ? files.find((file) => file.path === selectedFile)
    : sortedFiles[0];

  const progress = scan?.progress?.total
    ? Math.round(
        (scan.progress.done / scan.progress.total) * 100
      )
    : 0;

  const worst = totals.error
    ? "error"
    : totals.warning
      ? "warning"
      : totals.suggestion
        ? "suggestion"
        : "pass";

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
          <div className="topbar">
            <div>
              <div className="crumb">Workspace / Repository scan</div>
              <h1>
                {scan
                  ? `${scan.owner}/${scan.repo}`
                  : "Repository scan"}
              </h1>
            </div>

            <div className="topbar-actions">
              <Link to="/history?tab=scans" className="btn btn-line">
                Scan history
              </Link>

              <Link to="/scan" className="btn btn-cream">
                New scan
              </Link>
            </div>
          </div>

          {error && (
            <div className="banner">
              {error}
              <button
                className="btn btn-line btn-sm"
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
            </div>
          )}

          {loading && (
            <section className="panel">
              <div className="panel-body">
                Loading repository scan...
              </div>
            </section>
          )}

          {!loading && scan?.state === "running" && (
            <section className="panel">
              <div className="panel-head">
                <h2>Scanning repository...</h2>
                <span className="label">
                  {scan.progress?.done || 0} / {scan.progress?.total || 0} files
                </span>
              </div>

              <div className="panel-body">
                <div className="progress">
                  <span style={{ width: `${progress}%` }} />
                </div>

                <p className="muted">
                  {progress}% completed. Reviewing files two at a time.
                  This page will update automatically.
                </p>
              </div>
            </section>
          )}

          {!loading && scan?.state === "failed" && (
            <section className="panel">
              <div className="empty">
                <strong>Scan failed</strong>
                {scan.error || "An unexpected error occurred."}
                <Link to="/scan">Try another repository</Link>
              </div>
            </section>
          )}

          {!loading && scan?.state === "done" && (
            <>
              <section className="panel" style={{ marginBottom: 20 }}>
                <div className="result-head">
                  <div className="score">
                    <svg viewBox="0 0 100 100">
                      <circle
                        className="track"
                        cx="50"
                        cy="50"
                        r="46"
                        fill="none"
                        strokeWidth="3"
                      />
                      <circle
                        className="bar"
                        cx="50"
                        cy="50"
                        r="46"
                        fill="none"
                        strokeWidth="3"
                        strokeDasharray={2 * Math.PI * 46}
                        strokeDashoffset={
                          2 * Math.PI * 46 * (1 - (scan.score || 0) / 100)
                        }
                        transform="rotate(-90 50 50)"
                      />
                    </svg>

                    <div className="num">
                      <div>
                        {scan.score}
                        <small>/ 100</small>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="summary">
                      {files.length} files reviewed in{" "}
                      {scan.owner}/{scan.repo}.
                    </p>

                    <div className="meta">
                      <span className={`badge ${worst}`}>
                        {worst}
                      </span>

                      <span>Branch {scan.branch}</span>
                      <span>{scan.skipped || 0} files skipped</span>
                      <span>{timeAgo(scan.createdAt)}</span>

                      {files.some((file) => file.engine === "gemini") ? (
                        <span className="chip ai">Gemini AI</span>
                      ) : (
                        <span className="chip">Rules</span>
                      )}
                    </div>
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

                <div className="row scan-actions">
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
                </div>
              </section>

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
                        className={`file ${
                          selected?.path === file.path ? "active" : ""
                        }`}
                        key={file.path}
                        onClick={() => setSelectedFile(file.path)}
                      >
                        <span className="path">{file.path}</span>

                        <span className={`s ${file.status}`}>
                          {file.score}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="file-detail">
                    {selected ? (
                      <>
                        <div className="label">
                          {selected.path} · {selected.lines} lines
                        </div>

                        <h3>{selected.path}</h3>

                        <p className="summary">
                          {selected.summary}
                        </p>

                        <p className="muted">
                          {selected.language} · {selected.lines} lines ·
                          Score: {selected.score}
                        </p>

                        {selected.issues?.length ? (
                          selected.issues.map((issue, index) => (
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
                                <p>
                                  <strong>Suggestion:</strong>{" "}
                                  {issue.suggestion}
                                </p>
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
                        <strong>No files available</strong>
                        This scan did not return any reviewed files.
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default ScanReport;
