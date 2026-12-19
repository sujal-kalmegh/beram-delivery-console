import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";

const CENTER = [21.1458, 79.0882];
const riderColor = (n) => (n >= 2 ? "#dc2626" : n === 1 ? "#f59e0b" : "#16a34a"); // full / busy / free

export default function RiderMap({ riders, stores, selectedId, onSelect, selectedOrders }) {
  return (
    <MapContainer center={CENTER} zoom={12} scrollWheelZoom className="map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {stores.map((s) => (
        <CircleMarker key={`s${s.id}`} center={[s.lat, s.lng]} radius={6} pathOptions={{ color: "#1d4ed8", fillColor: "#3b82f6", fillOpacity: 1 }}>
          <Tooltip>🏪 {s.name}</Tooltip>
        </CircleMarker>
      ))}

      {selectedOrders.map((o) => (
        <CircleMarker key={`c${o.id}`} center={[o.customer_lat, o.customer_lng]} radius={7} pathOptions={{ color: "#7e22ce", fillColor: "#a855f7", fillOpacity: 1 }}>
          <Tooltip>📦 Order #{o.id} to {o.customer_name}</Tooltip>
        </CircleMarker>
      ))}

      {riders.map((r) => (
        <CircleMarker
          key={`r${r.id}`}
          center={[r.lat, r.lng]}
          radius={r.id === selectedId ? 12 : 9}
          pathOptions={{ color: r.id === selectedId ? "#111827" : "#fff", weight: 3, fillColor: riderColor(r.active_orders), fillOpacity: 1 }}
          eventHandlers={{ click: () => onSelect(r.id) }}
        >
          <Tooltip>🏍 {r.name} ({r.active_orders} active)</Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}