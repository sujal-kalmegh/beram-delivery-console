const EARTH_RADIUS_KM = 6371;
const rad = (deg) => (deg * Math.PI) / 180;

// Haversine: great-circle distance between two {lat, lng} points
export function haversineKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

// Move `stepKm` from one point toward another. Snaps to the target if close enough.
export function stepToward(from, to, stepKm) {
  const dist = haversineKm(from, to);
  if (dist <= stepKm) return { lat: to.lat, lng: to.lng, arrived: true };
  const f = stepKm / dist;
  return {
    lat: from.lat + (to.lat - from.lat) * f,
    lng: from.lng + (to.lng - from.lng) * f,
    arrived: false,
  };
}