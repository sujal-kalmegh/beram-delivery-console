import { ACTIVE } from "../constants";

export default function RiderPanel({ rider, orders, onClose }) {
  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const done = orders.filter((o) => !ACTIVE.includes(o.status));
  return (
    <div className="card">
      <div className="order-head">
        <h3>🏍 {rider.name}</h3>
        <button className="link" onClick={onClose}>Close</button>
      </div>
      <div className="muted small">{rider.lat.toFixed(4)}, {rider.lng.toFixed(4)} · {rider.active_orders}/2 active</div>

      <h4>Active orders</h4>
      {active.length === 0 && <div className="muted small">Idle</div>}
      {active.map((o) => (
        <div className="order" key={o.id}>
          <div className="order-head"><strong>#{o.id}</strong><span className={`pill ${o.status}`}>{o.status.replace("_", " ")}</span></div>
          <div className="muted">{o.store_name} → {o.customer_name}</div>
        </div>
      ))}

      <h4>Recent</h4>
      {done.slice(0, 5).map((o) => (
        <div className="muted small" key={o.id}>#{o.id} · {o.status} · {o.customer_name}</div>
      ))}
    </div>
  );
}