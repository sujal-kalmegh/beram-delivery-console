import { useState } from "react";
import { api } from "../api";
import { COLUMNS } from "../constants";

function OrderCard({ order, busy, onAction }) {
  const canAccept = order.status === "placed";
  const canCancel = order.status === "placed" || order.status === "accepted";
  return (
    <div className="order">
      <div className="order-head">
        <strong>#{order.id}</strong>
        <span>₹{Number(order.amount).toFixed(0)}</span>
      </div>
      <div className="muted">{order.store_name}</div>
      <div>{order.customer_name}</div>
      {order.rider_name && <div className="rider-tag">🏍 {order.rider_name}</div>}
      {order.status === "accepted" && !order.rider_name && <div className="muted">Waiting for a free rider…</div>}
      {(canAccept || canCancel) && (
        <div className="actions">
          {canAccept && <button disabled={busy} onClick={() => onAction(order.id, "accept")}>Accept</button>}
          {canCancel && <button className="danger" disabled={busy} onClick={() => onAction(order.id, "cancel")}>Cancel</button>}
        </div>
      )}
    </div>
  );
}

export default function OrderBoard({ orders, counts, onChanged }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function act(id, action) {
    setBusyId(id);
    setError("");
    try {
      await api(`/orders/${id}/${action}`, { method: "POST" });
    } catch (err) {
      setError(`Order #${id}: ${err.message}`); // the server's rule message
    } finally {
      setBusyId(null);
      onChanged();
    }
  }

  return (
    <section>
      {error && <p className="error">{error}</p>}
      <div className="board">
        {COLUMNS.map((col) => {
          const items = orders.filter((o) => o.status === col.key);
          const finished = col.key === "delivered" || col.key === "cancelled";
          return (
            <div className="column" key={col.key}>
              <h3>
                {col.label} <span className="badge">{counts?.[col.key] ?? items.length}</span>
              </h3>
              {finished && <div className="muted small">latest {items.length}</div>}
              {items.map((o) => (
                <OrderCard key={o.id} order={o} busy={busyId === o.id} onAction={act} />
              ))}
              {items.length === 0 && <div className="muted small">No orders</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}