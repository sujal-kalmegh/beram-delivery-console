import { api } from "../api";
import { useAuth } from "../auth.jsx";
import { usePolling } from "../usePolling";
import { ACTIVE } from "../constants";

const loadOrders = () => api("/orders/mine?limit=50");
const loadMe = () => api("/riders/me");

const STEPS = [
  { key: "rider_assigned", label: "Go to store" },
  { key: "picked_up", label: "Deliver to customer" },
];

function Steps({ status }) {
  const current = status === "delivered" ? STEPS.length : STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="steps">
      {STEPS.map((s, i) => (
        <li key={s.key} className={i < current ? "done" : i === current ? "now" : ""}>{s.label}</li>
      ))}
      <li className={status === "delivered" ? "done" : ""}>Delivered</li>
    </ol>
  );
}

function OrderCard({ order }) {
  return (
    <div className="order">
      <div className="order-head">
        <strong>#{order.id}</strong>
        <span className={`pill ${order.status}`}>{order.status.replace("_", " ")}</span>
      </div>
      <div>{order.store_name} → {order.customer_name}</div>
      <div className="muted small">₹{Number(order.amount).toFixed(0)}</div>
      <Steps status={order.status} />
    </div>
  );
}

export default function RiderPage() {
  const { user, logout } = useAuth();
  const orders = usePolling(loadOrders, 2000);
  const me = usePolling(loadMe, 2000);

  const list = orders.data?.orders || [];
  const active = list.filter((o) => ACTIVE.includes(o.status));
  const history = list.filter((o) => !ACTIVE.includes(o.status));
  const error = orders.error || me.error;

  return (
    <div className="page rider-page">
      <header className="topbar">
        <h1>🏍 {user.name}</h1>
        <button onClick={logout}>Log out</button>
      </header>

      {error && <p className="error">Connection problem: {error.message}. Retrying…</p>}

      <div className="card">
        <div className="order-head">
          <div>
            <div className="muted small">Active orders</div>
            <strong>{me.data ? `${me.data.active_orders} / 2` : "…"}</strong>
          </div>
          <div>
            <div className="muted small">Delivered (recent)</div>
            <strong>{history.filter((o) => o.status === "delivered").length}</strong>
          </div>
          <div>
            <div className="muted small">Position</div>
            <strong>{me.data ? `${me.data.lat.toFixed(4)}, ${me.data.lng.toFixed(4)}` : "…"}</strong>
          </div>
        </div>
      </div>

      <h3 className="section-title">Active orders</h3>
      {active.length === 0 && <div className="card muted">No active orders. You will be assigned one automatically.</div>}
      {active.map((o) => <OrderCard key={o.id} order={o} />)}

      <h3 className="section-title">Recent deliveries</h3>
      {history.length === 0 && <div className="muted small">Nothing yet</div>}
      {history.slice(0, 10).map((o) => <OrderCard key={o.id} order={o} />)}
    </div>
  );
}