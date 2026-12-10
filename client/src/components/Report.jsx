
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import Sidebar from "./Sidebar";
import Header from "./Header";

const STATUS = {
  error: "Error",
  warning: "Warning",
  suggestion: "Suggestion",
  pass: "Passed",
};

function Badge({ status }) {
  return (
    <span className={`badge ${status}`}>
      {STATUS[status] || status}
    </span>
  );
}

function ScoreRing({ score = 0 }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));

  return (
    <div className="score">
      <svg viewBox="0 0 100 100">
        <circle
          className="track"
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="3"
        />
        <circle
          className="bar"
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - safeScore / 100)}
        />
      </svg>
      <div className="num">
        <div>{safeScore}<small>/ 100</small></div>
      </div>
    </div>
  );
}

function EngineChip({ engine }) {
  return engine === "gemini" ? (
    <span className="chip ai">Gemini AI</span>
  ) : (
    <span className="chip">Rules</span>
  );
}

function Report({ health, user, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const codeViewRef = useRef(null);

  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [actionError, setActionError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    api(`/reviews/${id}`)
      .then((data) => {
        if (active) setReview(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const issues = review?.issues || [];
  const lines = useMemo(
    () => (review?.code || "").split("\n"),
    [review?.code]
  );

  const lineSeverity = useMemo(() => {
    const rank = { error: 3, warning: 2, suggestion: 1 };
    const result = {};

    issues.forEach((issue) => {
      if (
        issue.line &&
        (!result[issue.line] ||
          rank[issue.severity] > rank[result[issue.line]])
      ) {
        result[issue.line] = issue.severity;
      }
    });

    return result;
  }, [issues]);

  const counts = {
    error: issues.filter((issue) => issue.severity === "error").length,
    warning: issues.filter((issue) => issue.severity === "warning").length,
    suggestion: issues.filter((issue) => issue.severity === "suggestion").length,
  };

  const visibleIssues = issues
    .map((issue, index) => ({ ...issue, originalIndex: index }))
    .filter((issue) => filter === "all" || issue.severity === filter);

  useEffect(() => {
    document.title = review
      ? `${review.title} · ReviewBot`
      : "Report · ReviewBot";
  }, [review]);

  function handleIssueClick(issue) {
    setSelectedIssue(issue.originalIndex);

    if (!issue.line || !codeViewRef.current) return;

    const row = codeViewRef.current.querySelector(`#L${issue.line}`);

    if (row) {
      codeViewRef.current.scrollTo({
        top: row.offsetTop - codeViewRef.current.clientHeight / 3,
        behavior: "smooth",
      });

      row.animate(
        [
          { outline: "1px solid #e8e1d3" },
          { outline: "1px solid transparent" },
        ],
        { duration: 1400 }
      );
    }
  }

  async function handleDownload() {
    setActionError("");
    setPdfLoading(true);

    try {
      const token = localStorage.getItem("rb_token");

      const response = await fetch(`/api/reviews/${id}/pdf`, {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      });

      if (!response.ok) {
        throw new Error("Could not download the PDF.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = `reviewbot-report-${id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setPdfLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteArmed) {
      setDeleteArmed(true);

      setTimeout(() => {
        setDeleteArmed(false);
      }, 3000);

      return;
    }

    try {
      setActionError("");
      await api(`/reviews/${id}`, { method: "DELETE" });
      navigate(review.isOwner ? "/history" : "/history");
    } catch (err) {
      setActionError(err.message);
      setDeleteArmed(false);
    }
  }

  function handleRerun() {
    try {
      sessionStorage.setItem("rb_rerun", review.code);
    } catch {
      setActionError("Could not prepare the code for another review.");
      return;
    }

    navigate("/review");
  }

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
              <div className="crumb">
                <Link to="/history">History</Link> / Report
              </div>
              <h1>
                {review
                  ? review.title.length > 40
                    ? `${review.title.slice(0, 38)}…`
                    : review.title
                  : "Report"}
              </h1>
            </div>

            {review && (
              <div className="topbar-actions">
                <button className="btn btn-line" onClick={handleRerun}>
                  Re-run review
                </button>

                {review.canDelete !== false && (
                  <button
                    className="btn btn-line btn-danger"
                    onClick={handleDelete}
                  >
                    {deleteArmed ? "Click again to delete" : "Delete"}
                  </button>
                )}

                <button
                  className="btn btn-cream"
                  onClick={handleDownload}
                  disabled={pdfLoading}
                >
                  {pdfLoading ? "Preparing..." : "Download PDF"}
                </button>
              </div>
            )}
          </div>

          {actionError && (
            <div className="banner">{actionError}</div>
          )}

          {loading ? (
            <div className="panel">
              <div className="panel-body">
                <div className="skeleton" />
              </div>
            </div>
          ) : error ? (
            <div className="panel">
              <div className="empty">
                <strong>Report not found</strong>
                {error}
                <br />
                <br />
                <Link to="/history">Back to history</Link>
              </div>
            </div>
          ) : review ? (
            <div className="grid-3-1">
              <section className="panel">
                <div className="panel-head">
                  <h2>Code</h2>
                  <span className="label">
                    {review.language} · {lines.length} lines
                    {review.fileName ? ` · ${review.fileName}` : ""}
                    {" · "}
                    {new Date(review.createdAt).toLocaleString("en-IN")}
                    {!review.isOwner && review.owner
                      ? ` · by ${review.owner.name}`
                      : ""}
                  </span>
                </div>

                <div className="codeview" ref={codeViewRef}>
                  {lines.map((line, index) => (
                    <div
                      className={`ln ${lineSeverity[index + 1] || ""}`}
                      id={`L${index + 1}`}
                      key={index}
                    >
                      <span className="n">{index + 1}</span>
                      <span className="t">{line || " "}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-body">
                  <div className="result-head">
                    <ScoreRing score={review.score} />

                    <div>
                      <p className="summary">{review.summary}</p>

                      <div className="meta">
                        <Badge status={review.status} />
                        <EngineChip engine={review.engine} />
                        <span>{review.language || ""}</span>

                        {review.durationMs ? (
                          <span>
                            {(review.durationMs / 1000).toFixed(1)}s
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="counts">
                    <div>
                      <span className="badge error">Errors</span>
                      <b>{counts.error}</b>
                    </div>

                    <div>
                      <span className="badge warning">Warnings</span>
                      <b>{counts.warning}</b>
                    </div>

                    <div>
                      <span className="badge suggestion">Suggestions</span>
                      <b>{counts.suggestion}</b>
                    </div>
                  </div>

                  {issues.length > 0 && (
                    <div className="filters">
                      {["all", "error", "warning", "suggestion"]
                        .filter(
                          (value) =>
                            value === "all" || counts[value] > 0
                        )
                        .map((value) => (
                          <button
                            key={value}
                            className={`filter ${
                              filter === value ? "active" : ""
                            }`}
                            onClick={() => setFilter(value)}
                          >
                            {value === "all"
                              ? `All ${issues.length}`
                              : `${STATUS[value]}s ${counts[value]}`}
                          </button>
                        ))}
                    </div>
                  )}

                  <ul className="issues">
                    {visibleIssues.length > 0 ? (
                      visibleIssues.map((issue) => (
                        <li
                          className={`issue ${
                            selectedIssue === issue.originalIndex
                              ? "focus"
                              : ""
                          }`}
                          key={issue.originalIndex}
                          onClick={() => handleIssueClick(issue)}
                        >
                          <div className="where">
                            <Badge status={issue.severity} />
                            <span className="label">
                              {issue.line
                                ? `Line ${issue.line}`
                                : "Whole file"}
                            </span>
                            <span className="label">{issue.category}</span>
                          </div>

                          <div>
                            <div className="msg">{issue.message}</div>
                            {issue.fix && (
                              <div className="fix">{issue.fix}</div>
                            )}
                          </div>
                        </li>
                      ))
                    ) : (
                      <li className="empty">
                        <strong>Looks good to merge</strong>
                        No problems found in this code.
                      </li>
                    )}
                  </ul>
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export default Report;
