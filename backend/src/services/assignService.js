import pool from "../db/pool.js";
import { withTransaction } from "../db/tx.js";
import { applyTransition, getOrder } from "./orderService.js";
import { pickNearestRider } from "./riderPicker.js";

const ASSIGN_LOCK = 7001;

// Only one assignment transaction runs at a time. It is released on COMMIT/ROLLBACK.
// Always take this lock BEFORE any order row lock, so two transactions can't deadlock.
const lockAssignments = (client) => client.query("SELECT pg_advisory_xact_lock($1)", [ASSIGN_LOCK]);

// Must run inside a transaction that already holds the assignment lock.
async function assignRider(client, orderId) {
  const { rows } = await client.query(
    `SELECT o.status, s.lat, s.lng
     FROM orders o JOIN stores s ON s.id = o.store_id
     WHERE o.id = $1 FOR UPDATE OF o`,
    [orderId]
  );
  const order = rows[0];
  if (!order || order.status !== "accepted") return null;

  // Active order count per rider (fresh, because we hold the lock)
  const { rows: riders } = await client.query(
    `SELECT r.id, r.lat, r.lng, COUNT(o.id)::int AS active
     FROM riders r
     LEFT JOIN orders o ON o.rider_id = r.id AND o.status IN ('rider_assigned', 'picked_up')
     GROUP BY r.id`
  );

  const rider = pickNearestRider(riders, order); // nearest to the store (pickup point)
  if (!rider) return null;

  await applyTransition(client, orderId, "rider_assigned", "system", rider.id);
  return rider.id;
}

// Accept + try to assign, atomically
export async function acceptOrder(orderId) {
  await withTransaction(async (client) => {
    await lockAssignments(client);
    await applyTransition(client, orderId, "accepted", "admin");
    await assignRider(client, orderId); // null is fine: the order waits as 'accepted'
  });
  return getOrder(orderId);
}

// Background retry for accepted orders that had no free rider
export async function assignWaitingOrders() {
  const { rows } = await pool.query(
    "SELECT id FROM orders WHERE status = 'accepted' ORDER BY accepted_at, id"
  );
  for (const { id } of rows) {
    const riderId = await withTransaction(async (client) => {
      await lockAssignments(client);
      return assignRider(client, id);
    });
    if (!riderId) break; // no capacity left; the next tick tries again
  }
}