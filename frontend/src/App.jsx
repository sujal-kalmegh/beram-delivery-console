import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Login from "./pages/Login.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import RiderPage from "./pages/RiderPage.jsx";

const home = (user) => (user.role === "admin" ? "/admin" : "/rider");

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={home(user)} replace />; // wrong role: send to own page
  return children;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading…</p>;
  return <Navigate to={user ? home(user) : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Protected role="admin"><AdminDashboard /></Protected>} />
      <Route path="/rider" element={<Protected role="rider"><RiderPage /></Protected>} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}