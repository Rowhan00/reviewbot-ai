
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import Sidebar from "./Sidebar";
import Header from "./Header";

const SAMPLE = `const express = require('express');
const app = express();
var users = [];

app.get('/user', function (req, res) {
  const id = req.query.id
  const user = users.find(u => u.id == id);
  console.log("found user", user);
  res.send(eval('(' + JSON.stringify(user) + ')'));
});

const API_KEY = "sk-live-12345-secret";
app.listen(3000);`;

const LANGUAGES = [
  "auto", "javascript", "typescript", "python",
  "java", "cpp", "c", "go", "php"
];

const ALLOWED = [
  ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx",
  ".py", ".java", ".c", ".h", ".cpp", ".cc",
  ".hpp", ".go", ".php", ".rb", ".cs", ".kt",
  ".swift", ".rs"
];

function CodeReview({ health, user, onLogout }) {
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("auto");
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [pipeline, setPipeline] = useState([]);
  const [runState, setRunState] = useState("Idle");
  const [selectedLine, setSelectedLine] = useState(null);

  const fileRef = useRef(null);
  const codeRef = useRef(null);

  useEffect(() => {
    const rerun = sessionStorage.getItem("rb_rerun");

    if (rerun) {
      setCode(rerun);
      sessionStorage.removeItem("rb_rerun");
    } else {
      setCode(localStorage.getItem("rb_draft") || "");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("rb_draft", code);
  }, [code]);

  async function submitReview(event) {
    event?.preventDefault();

    if (!code.trim()) {
      setError("Paste some code or upload a file first.");
      return;
    }

    if (code.length > 50000) {
      setError("Code is too long. Maximum 50,000 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setReview(null);
    setSelectedLine(null);
    setRunState("Running");

    const steps = [
      "Code received",
      "Language detected",
      "AI analysis",
      "Score calculated",
      "Saved to MongoDB"
    ];

    setPipeline(steps.map((label) => ({
      label,
      status: "running"
    })));

    try {
      const result = await api("/reviews", {
        method: "POST",
        body: { code, title, language }
      });

      setReview(result);
      setPipeline(steps.map((label) => ({
        label,
        status: "done"
      })));
      setRunState("Completed");
    } catch (err) {
      setError(err.message);
      setRunState("Failed");
      setPipeline([]);
    } finally {
      setLoading(false);
    }
  }

  async function uploadFile(file) {
    if (!file) return;

    const extension = "." + file.name.split(".").pop().toLowerCase();

    if (!ALLOWED.includes(extension)) {
      setError("This file type is not supported.");
      return;
    }

    if (file.size > 200 * 1024) {
      setError("File is too big. Maximum size is 200 KB.");
      return;
    }

    if (loading) return;

    const data = new FormData();
    data.append("file", file);
    data.append("title", title);
    data.append("language", language);

    setLoading(true);
    setError("");
    setReview(null);
    setRunState("Uploading");
    setPipeline([]);

    try {
      const result = await api("/reviews/upload", {
        method: "POST",
        body: data
      });

      setCode(result.code);
      setTitle(result.title);
      setReview(result);
      setPipeline([
        "File uploaded",
        "Language detected",
        "AI analysis",
        "Score calculated",
        "Saved to MongoDB"
      ].map((label) => ({ label, status: "done" })));
      setRunState("Completed");
    } catch (err) {
      setError(err.message);
      setRunState("Failed");
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function downloadPdf() {
    if (!review?._id) return;

    try {
      const token = localStorage.getItem("rb_token");

      const response = await fetch(
        `/api/reviews/${review._id}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Could not download the PDF.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `reviewbot-report-${review._id}.pdf`;
      link.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  function goToLine(line) {
    if (!line || !codeRef.current) return;

    const lines = code.split("\n");
    const position = lines
      .slice(0, line - 1)
      .join("\n").length + (line > 1 ? 1 : 0);

    setSelectedLine(line);
    codeRef.current.focus();
    codeRef.current.setSelectionRange(position, position);
  }

  const issues = review?.issues || [];

  const counts = {
    error: issues.filter((i) => i.severity === "error").length,
    warning: issues.filter((i) => i.severity === "warning").length,
    suggestion: issues.filter((i) => i.severity === "suggestion").length
  };

  const visibleIssues = filter === "all"
    ? issues
    : issues.filter((i) => i.severity === filter);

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
          <div className="crumb">Workspace / Review</div>
          <h1>Review code</h1>

          {error && (
            <div className="banner">
              {error}
            </div>
          )}

          <div className="grid-3-1">
            <section className="panel editor-panel">
              <form onSubmit={submitReview}>
                <div className="editor-tools">
                  <input
                    className="input"
                    placeholder="Title (optional)"
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />

                  <select
                    className="select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang === "auto" ? "Auto-detect" : lang}
                      </option>
                    ))}
                  </select>

                  <label className="btn btn-line upload-btn">
                    Upload file
                    <input
                      ref={fileRef}
                      type="file"
                      hidden
                      accept={ALLOWED.join(",")}
                      onChange={(e) => uploadFile(e.target.files[0])}
                    />
                  </label>
                </div>

                <div className="editor">
                  <div className="gutter">
                    {code.split("\n").map((_, index) => (
                      <div key={index + 1}>
                        {index + 1}
                      </div>
                    ))}
                  </div>

                  <div className="editor-body">
                    <textarea
                      ref={codeRef}
                      className="code-input"
                      spellCheck="false"
                      placeholder="// Paste your code here"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        setReview(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Tab") {
                          e.preventDefault();
                          const start = e.target.selectionStart;
                          const end = e.target.selectionEnd;

                          setCode(
                            code.slice(0, start) +
                            "  " +
                            code.slice(end)
                          );

                          requestAnimationFrame(() => {
                            e.target.setSelectionRange(
                              start + 2,
                              start + 2
                            );
                          });
                        }

                        if (
                          e.key === "Enter" &&
                          (e.ctrlKey || e.metaKey)
                        ) {
                          submitReview();
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="editor-foot">
                  <span>
                    {code.split("\n").length} lines · {code.length} chars
                    {" · "}
                    <button
                      type="button"
                      className="filter"
                      onClick={() => {
                        setCode(SAMPLE);
                        setTitle("User lookup route");
                      }}
                    >
                      Load sample
                    </button>
                  </span>

                  <button
                    className="btn btn-cream"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Reviewing..." : "Review code"}
                  </button>
                </div>
              </form>
            </section>

            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: 20,
              minWidth: 0
            }}>
              <section className="panel">
                <div className="panel-head">
                  <h2>Pipeline</h2>
                  <span className="label">{runState}</span>
                </div>

                <ol className="pipeline">
                  {pipeline.length ? pipeline.map((step, index) => (
                    <li
                      className={`step ${step.status}`}
                      key={index}
                    >
                      <span className="no">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="title">{step.label}</span>
                      <span className="time">
                        {step.status === "done" ? "Done" : ""}
                      </span>
                    </li>
                  )) : (
                    <li className="step">
                      <span className="no">01</span>
                      <span className="title">Waiting for code</span>
                    </li>
                  )}
                </ol>
              </section>

              <section className="panel" id="resultPanel">
                {!review ? (
                  <div className="empty">
                    <strong>No review yet</strong>
                    Paste code and press Review code.
                    Issues will appear here.
                  </div>
                ) : (
                  <>
                    <div className="result-head">
                      <div className="score">
                        <div className="num">
                          {review.score}
                          <small>/ 100</small>
                        </div>
                      </div>

                      <div>
                        <p className="summary">{review.summary}</p>
                        <div className="meta">
                          <span className={`badge ${review.status}`}>
                            {review.status}
                          </span>
                          <span>{review.engine}</span>
                          <span>{review.language}</span>
                        </div>

                        <div style={{
                          display: "flex",
                          gap: 8,
                          marginTop: 12,
                          flexWrap: "wrap"
                        }}>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={downloadPdf}
                          >
                            Download PDF
                          </button>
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

                    <div className="filters">
                      {["all", "error", "warning", "suggestion"].map((item) => (
                        <button
                          type="button"
                          key={item}
                          className={`filter ${filter === item ? "active" : ""}`}
                          onClick={() => setFilter(item)}
                        >
                          {item}
                        </button>
                      ))}
                    </div>

                    <ul className="issues">
                      {visibleIssues.length ? visibleIssues.map((issue, index) => (
                        <li
                          className={`issue ${selectedLine === issue.line ? "focus" : ""}`}
                          key={index}
                          onClick={() => goToLine(issue.line)}
                        >
                          <div className="where">
                            <span className={`badge ${issue.severity}`}>
                              {issue.severity}
                            </span>
                            <span className="label">
                              {issue.line ? `Line ${issue.line}` : "Whole file"}
                            </span>
                          </div>

                          <div>
                            <div className="msg">{issue.message}</div>
                            {issue.fix && (
                              <div className="fix">{issue.fix}</div>
                            )}
                          </div>
                        </li>
                      )) : (
                        <li className="empty">
                          <strong>Looks good to merge</strong>
                          No issues found in this category.
                        </li>
                      )}
                    </ul>
                  </>
                )}
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default CodeReview;
