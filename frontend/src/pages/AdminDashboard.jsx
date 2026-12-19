import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth.jsx";
import { usePolling } from "../usePolling";
import OrderBoard from "../components/OrderBoard.jsx";
import CreateOrderForm from "../components/CreateOrderForm.jsx";
import RiderMap from "../components/RiderMap.jsx";
import RiderPanel from "../components/RiderPanel.jsx";

// Defined outside the component so the polling hook gets stable function references
const loadBoard = () => api("/orders/board");
const loadRiders = () => api("/riders");

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [selectedId, setSelectedId] = useState(null);
  const [stores, setStores] = useState([]);

  const board = usePolling(loadBoard, 2000);
  const riders = usePolling(loadRiders, 1500);

  const loadRiderOrders = useCallback(
    () => (selectedId ? api(`/riders/${selectedId}/orders`) : Promise.resolve(null)),
    [selectedId]
  );
  const riderOrders = usePolling(loadRiderOrders, 2000);

  useEffect(() => {
    api("/stores").then(setStores).catch(() => {});
  }, []);

  const riderList = riders.data || [];
  const selected = riderList.find((r) => r.id === selectedId) || null;
  // ignore leftovers from a previously selected rider
  const selectedOrders = (riderOrders.data?.orders || []).filter((o) => o.rider_id === selectedId);
  const mapOrders = selectedOrders.filter((o) => o.status === "rider_assigned" || o.status === "picked_up");

  const refreshAll = () => {
    board.reload();
    riders.reload();
    riderOrders.reload();
  };
  const offline = board.error || riders.error;

  return (
    <div className="page">
      <header className="topbar">
        <h1>Delivery Management Console</h1>
        <div className="topbar-right">
          <span className="muted">{user.name} (admin)</span>
          <button onClick={logout}>Log out</button>
        </div>
      </header>

      {offline && <p className="error">Connection problem: {offline.message}. Retrying…</p>}

      <div className="top-grid">
        <div className="card map-card">
          <div className="legend">
            <span><i style={{ background: "#16a34a" }} /> free</span>
            <span><i style={{ background: "#f59e0b" }} /> 1 order</span>
            <span><i style={{ background: "#dc2626" }} /> 2 orders</span>
            <span><i style={{ background: "#3b82f6" }} /> store</span>
            <span className="muted">Click a rider to see their orders</span>
          </div>
          <RiderMap riders={riderList} stores={stores} selectedId={selectedId} onSelect={setSelectedId} selectedOrders={mapOrders} />
        </div>

        <aside>
          {selected ? (
            <RiderPanel rider={selected} orders={selectedOrders} onClose={() => setSelectedId(null)} />
          ) : (
            <CreateOrderForm onCreated={refreshAll} />
          )}
        </aside>
      </div>

      <OrderBoard orders={board.data?.orders || []} counts={board.data?.counts} onChanged={refreshAll} />
    </div>
  );
}