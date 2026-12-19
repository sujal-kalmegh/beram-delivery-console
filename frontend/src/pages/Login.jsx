import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

const DEMO = [
  { label: "Admin", email: "admin@demo.com", password: "Admin@123" },
  { label: "Rider", email: "rider1@demo.com", password: "Rider@123" },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(em, pw) {
    setBusy(true);
    setError("");
    try {
      const user = await login(em, pw);
      navigate(user.role === "admin" ? "/admin" : "/rider", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    signIn(email, password);
  }

  function useDemo(d) {
    setEmail(d.email);
    setPassword(d.password);
    signIn(d.email, d.password);
  }

  return (
    <div className="login-wrap">
      <div className="login-stack">
        <form className="card login" onSubmit={submit}>
          <h1>Delivery Console</h1>
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error && <p className="error">{error}</p>}
          <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>

        <div className="card demo">
          <h3>Demo logins</h3>
          <p className="muted small">The first request may take up to a minute while the free server wakes up.</p>
          {DEMO.map((d) => (
            <div className="demo-row" key={d.label}>
              <div>
                <strong>{d.label}</strong>
                <div className="muted small">{d.email} / {d.password}</div>
              </div>
              <button type="button" disabled={busy} onClick={() => useDemo(d)}>Login as {d.label}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}