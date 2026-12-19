import pool from "../db/pool.js";
import { withTransaction } from "../db/tx.js";
import { applyTransition } from "./orderService.js";
import { stepToward } from "../utils/geo.js";

// Metres per second. Real bikes are ~6 m/s, which is too slow to demo, so the default is faster.
const SPEED_MPS = Number(process.env.SIM_SPEED_MPS) || 60;
const STEP_KM = SPEED_MPS / 1000; // the tick runs once per second

// One row per busy rider: the order they are working on right now
const CURRENT_TARGETS = `
  SELECT r.id AS rider_id, r.lat, r.lng,
         o.id AS order_id, o.status,
         s.lat AS store_lat, s.lng AS store_lng,
         o.customer_lat, o.customer_lng
  FROM riders r
  JOIN LATERAL (
    SELECT * FROM orders
    WHERE rider_id = r.id AND status IN ('rider_assigned', 'picked_up')
    ORDER BY (status = 'picked_up') DESC, accepted_at, id
    LIMIT 1
  ) o ON true
  JOIN stores s ON s.id = o.store_id`;

async function moveRider(row) {
  const heading = row.status === "rider_assigned"
    ? { lat: row.store_lat, lng: row.store_lng }
    : { lat: row.customer_lat, lng: row.customer_lng };

  const next = stepToward({ lat: row.lat, lng: row.lng }, heading, STEP_KM);

  // Position and status change commit together, so they never disagree
  await withTransaction(async (client) => {
    await client.query(
      "UPDATE riders SET lat = $1, lng = $2, updated_at = now() WHERE id = $3",
      [next.lat, next.lng, row.rider_id]
    );
    if (next.arrived) {
      const to = row.status === "rider_assigned" ? "picked_up" : "delivered";
      await applyTransition(client, row.order_id, to, "system");
      console.log(`[sim] order ${row.order_id} -> ${to} (rider ${row.rider_id})`);
    }
  });
}

export async function simulateTick() {
  const { rows } = await pool.query(CURRENT_TARGETS);
  for (const row of rows) {
    try {
      await moveRider(row);
    } catch (err) {
      console.error(`[sim] rider ${row.rider_id}:`, err.message); // one failure doesn't stop the others
    }
  }
}