
import { useState } from "react";
import { api } from "../api";

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/auth/login" : "/auth/signup";

      const body =
        mode === "login"
          ? { email, password }
          : { name, email, password };

      const result = await api(endpoint, {
        method: "POST",
        body,
      });

      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth grain">
      <section className="auth-art">
        <a className="logo" href="/">
          ReviewBot
        </a>

        <div>
          <h1>Read before<br />you merge</h1>
          <p>
            AI-powered code reviews, repository scans
            and code quality analytics.
          </p>
        </div>
      </section>

      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>
            {mode === "login" ? "Welcome back" : "Create account"}
          </h2>

          <p className="sub">
            {mode === "login"
              ? "Log in to see your reviews and scans."
              : "Create your ReviewBot account."}
          </p>

          {mode === "signup" && (
            <label className="field">
              <span className="label">Full name</span>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                placeholder="Your name"
              />
            </label>
          )}

          <label className="field">
            <span className="label">Email</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </label>

          <label className="field">
            <span className="label">Password</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === "signup" ? 8 : undefined}
              placeholder="Enter password"
            />
          </label>

          <div className="form-error" role="alert">
            {error}
          </div>

          <button
            className="btn btn-cream"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Log in"
                : "Create account"}
          </button>

          <p className="auth-switch">
            {mode === "login"
              ? "New here? "
              : "Already registered? "}

            <a
              href="#auth"
              onClick={(e) => {
                e.preventDefault();
                setMode(mode === "login" ? "signup" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create an account" : "Log in"}
            </a>
          </p>
        </form>
      </section>
    </div>
  );
}

export default AuthScreen;
