
import { useEffect, useState } from "react";
import { api } from "../api";
import Sidebar from "./Sidebar";
import Header from "./Header";

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function TimelineChart({ data }) {
  const maxReviews = Math.max(1, ...data.map((item) => item.reviews));

  const points = data.map((item, index) => {
    const x = data.length === 1 ? 450 : 30 + (index / (data.length - 1)) * 840;
    const y = 220 - ((item.avgScore ?? 0) / 100) * 180;
    return { ...item, x, y };
  });

  const scorePoints = points.filter((point) => point.avgScore !== null);
  const scorePath = scorePoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <div className="chart-box tall">
      {data.length === 0 ? (
        <div className="empty">No activity yet.</div>
      ) : (
        <>
          <div className="chart-legend">
            <span>Reviews per day</span>
            <span>Average score</span>
          </div>

          <svg
            viewBox="0 0 900 270"
            role="img"
            aria-label="Daily reviews and average score timeline"
            style={{ width: "100%", height: "auto" }}
          >
            {[40, 100, 160, 220].map((y) => (
              <line
                key={y}
                x1="30"
                y1={y}
                x2="870"
                y2={y}
                stroke="#36332e"
                strokeDasharray="4 5"
              />
            ))}

            {points.map((point) => {
              const width = Math.min(24, 700 / data.length);

              return (
                <rect
                  key={point.date}
                  x={point.x - width / 2}
                  y={220 - (point.reviews / maxReviews) * 180}
                  width={width}
                  height={(point.reviews / maxReviews) * 180}
                  fill="#e8e1d3"
                  opacity="0.35"
                  rx="3"
                />
              );
            })}

            {scorePath && (
              <path
                d={scorePath}
                fill="none"
                stroke="#a9bd98"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {scorePoints.map((point) => (
              <circle
                key={point.date}
                cx={point.x}
                cy={point.y}
                r="3"
                fill="#a9bd98"
              />
            ))}

            {points.map((point, index) => {
              const interval = Math.max(1, Math.ceil(data.length / 10));

              if (index % interval !== 0 && index !== data.length - 1) {
                return null;
              }

              return (
                <text
                  key={point.date}
                  x={point.x}
                  y="250"
                  fill="#9b958a"
                  fontSize="11"
                  textAnchor="middle"
                >
                  {formatDate(point.date)}
                </text>
              );
            })}
          </svg>
        </>
      )}
    </div>
  );
}

function BarList({ rows, labelKey, valueKey, suffix = "" }) {
  const maximum = Math.max(1, ...rows.map((row) => row[valueKey] || 0));

  if (!rows.length) {
    return <div className="empty">No data yet.</div>;
  }

  return (
    <div className="bars">
      {rows.map((row, index) => (
        <div className="bar-row" key={`${row[labelKey]}-${index}`}>
          <span>{row[labelKey]}</span>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{
                width: `${((row[valueKey] || 0) / maximum) * 100}%`,
                background: "#9b958a",
              }}
            />
          </div>
          <span className="n">
            {row[valueKey]}{suffix}
          </span>
        </div>
      ))}
    </div>
  );
}

function StatusChart({ data }) {
  const statuses = [
    { key: "error", label: "Errors", color: "#d27a6c" },
    { key: "warning", label: "Warnings", color: "#d6b46f" },
    { key: "suggestion", label: "Suggestions", color: "#9fb4c6" },
    { key: "pass", label: "Passed", color: "#a9bd98" },
  ];

  const total = statuses.reduce(
    (sum, item) => sum + (data[item.key] || 0),
    0
  );

  let current = 0;

  const segments = statuses.map((item) => {
    const percentage = total
      ? ((data[item.key] || 0) / total) * 100
      : 0;

    const segment = `${item.color} ${current}% ${current + percentage}%`;
    current += percentage;
    return segment;
  });

  return (
    <div className="status-chart">
      <div
        className="status-donut"
        style={{
          background: total
            ? `conic-gradient(${segments.join(", ")})`
            : "#36332e",
        }}
      >
        <div className="status-donut-inner">
          <strong>{total}</strong>
          <span>Reviews</span>
        </div>
      </div>

      <div className="status-legend">
        {statuses.map((item) => (
          <div key={item.key}>
            <span>
              <i style={{ background: item.color }} />
              {item.label}
            </span>
            <strong>{data[item.key] || 0}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function Analytics({ health, user, onLogout }) {
  const [days, setDays] = useState("30");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      setLoading(true);
      setError("");

      try {
        const result = await api(`/analytics?days=${days}`);

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      active = false;
    };
  }, [days, refreshKey]);

  const overview = data?.overview || {};

  const number = (value) =>
    Number(value || 0).toLocaleString("en-IN");

  return (
    <div className="app grain">
      <Sidebar health={health} user={user} onLogout={onLogout} />

      <main className="main">
        <Header />

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="crumb">Insights / Analytics</div>
              <h1>Analytics</h1>
              <p>Understand your code quality and review activity.</p>
            </div>

            <select
              className="select"
              aria-label="Time range"
              value={days}
              onChange={(event) => setDays(event.target.value)}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          {error && (
            <div className="banner">
              <div>{error}</div>
              <button
                className="btn btn-line btn-sm"
                onClick={() => setRefreshKey((current) => current + 1)}
              >
                Retry
              </button>
            </div>
          )}

          <section className="stats">
            <div className="stat">
              <span className="value">
                {loading ? "…" : number(overview.reviews)}
              </span>
              <span className="label">Reviews</span>
            </div>

            <div className="stat">
              <span className="value">
                {loading ? "…" : number(overview.avgScore)}
                <small>/100</small>
              </span>
              <span className="label">Average score</span>
            </div>

            <div className="stat">
              <span className="value">
                {loading ? "…" : number(overview.issues)}
              </span>
              <span className="label">Issues found</span>
            </div>

            <div className="stat">
              <span className="value">
                {loading ? "…" : number(overview.aiReviews)}
              </span>
              <span className="label">AI reviews</span>
            </div>

            <div className="stat">
              <span className="value">
                {loading ? "…" : number(overview.avgRepoScore)}
                <small>/100</small>
              </span>
              <span className="label">Avg repo score</span>
            </div>
          </section>

          {loading && !data ? (
            <section className="panel">
              <div className="panel-body">Loading analytics...</div>
            </section>
          ) : data ? (
            <>
              <section className="panel">
                <div className="panel-head">
                  <h2>Activity and quality</h2>
                  <span className="label">
                    Reviews per day and average score
                  </span>
                </div>
                <TimelineChart data={data.timeline || []} />
              </section>

              <div className="grid-2">
                <section className="panel">
                  <div className="panel-head">
                    <h2>Results</h2>
                    <span className="label">Reviews by outcome</span>
                  </div>
                  <StatusChart data={data.byStatus || {}} />
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <h2>Issue types</h2>
                    <span className="label">What goes wrong most</span>
                  </div>
                  <BarList
                    rows={data.byCategory || []}
                    labelKey="category"
                    valueKey="count"
                  />
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <h2>Languages</h2>
                    <span className="label">Reviews and average score</span>
                  </div>
                  <BarList
                    rows={(data.byLanguage || []).map((item) => ({
                      ...item,
                      display: `${item.language} · ${item.avgScore}`,
                    }))}
                    labelKey="display"
                    valueKey="count"
                  />
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <h2>Repeat mistakes</h2>
                    <span className="label">Most frequent issues</span>
                  </div>

                  {data.topIssues?.length ? (
                    data.topIssues.map((issue, index) => (
                      <div
                        className="top-issue"
                        key={`${issue.message}-${index}`}
                      >
                        <div>
                          <span className={`badge ${issue.severity}`}>
                            {issue.severity}
                          </span>
                          <div style={{ marginTop: 6, fontSize: 13 }}>
                            {issue.message}
                          </div>
                        </div>
                        <span className="count">{issue.count}×</span>
                      </div>
                    ))
                  ) : (
                    <div className="empty">
                      <strong>Nothing yet</strong>
                      Review some code to see patterns.
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : (
            !loading && (
              <section className="panel">
                <div className="empty">
                  Analytics data is not available.
                </div>
              </section>
            )
          )}
        </div>
      </main>
    </div>
  );
}

export default Analytics;
