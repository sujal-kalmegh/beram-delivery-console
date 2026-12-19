import { useAuth } from "../auth.jsx";

export default function RiderPage() {
  const { user, logout } = useAuth();
  return (
    <div className="page">
      <header className="topbar">
        <h1>Rider: {user.name}</h1>
        <button onClick={logout}>Log out</button>
      </header>
      <p>Your orders will appear here (Phase 6).</p>
    </div>
  );
}