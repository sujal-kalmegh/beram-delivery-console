import { haversineKm } from "../utils/geo.js";

export const MAX_ACTIVE_ORDERS = 2;

// riders: [{ id, lat, lng, active }], point: { lat, lng }
export function pickNearestRider(riders, point, max = MAX_ACTIVE_ORDERS) {
  let best = null;
  let bestDist = Infinity;
  for (const r of riders) {
    if (r.active >= max) continue; // rider is at the limit
    const d = haversineKm(r, point);
    if (d < bestDist || (d === bestDist && r.active < best.active)) {
      best = r;
      bestDist = d;
    }
  }
  return best; // null when nobody has capacity
}