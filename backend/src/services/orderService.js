import pool from "../db/pool.js";
import { withTransaction } from "../db/tx.js";
import { AppError } from "../utils/AppError.js";
import { canTransition, SYSTEM_ONLY } from "./orderStatus.js";

// Static column names only, so there is no SQL injection risk
const TIMESTAMP_COL = {
  accepted: "accepted_at",
  picked_up: "picked_up_at",
  delivered: "delivered_at",
  cancelled: "cancelled_at",
};

const ORDER_SELECT = `
  SELECT o.id, o.status, o.amount, o.customer_name, o.customer_lat, o.customer_lng,
         o.store_id, s.name AS store_name, s.lat AS store_lat, s.lng AS store_lng,
         o.rider_id, u.name AS rider_name,
         o.created_at, o.accepted_at, o.picked_up_at, o.delivered_at, o.cancelled_at
  FROM orders o
  JOIN stores s ON s.id = o.store_id
  LEFT JOIN riders r ON r.id = o.rider_id
  LEFT JOIN users u ON u.id = r.user_id`;

export async function createOrder(data) {
  const store = await pool.query("SELECT id FROM stores WHERE id = $1", [data.store_id]);
  if (!store.rows[0]) throw new AppError(400, "Store does not exist");

  const { rows } = await pool.query(
    `INSERT INTO orders (store_id, customer_name, customer_lat, customer_lng, amount)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [data.store_id, data.customer_name, data.customer_lat, data.customer_lng, data.amount]
  );
  return getOrder(rows[0].id);
}

export async function getOrder(id) {
  const { rows } = await pool.query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
  if (!rows[0]) throw new AppError(404, "Order not found");
  return rows[0];
}

export async function listOrders({ status, riderId, limit = 50, offset = 0 }) {
  const where = [];
  const params = [];
  if (status) { params.push(status); where.push(`o.status = $${params.length}`); }
  if (riderId) { params.push(riderId); where.push(`o.rider_id = $${params.length}`); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const total = await pool.query(`SELECT count(*)::int AS n FROM orders o ${clause}`, params);
  params.push(limit, offset);
  const { rows } = await pool.query(
    `${ORDER_SELECT} ${clause} ORDER BY o.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { orders: rows, total: total.rows[0].n };
}

export async function statusSummary() {
  const { rows } = await pool.query("SELECT status, count(*)::int AS count FROM orders GROUP BY status");
  return Object.fromEntries(rows.map((r) => [r.status, r.count]));
}

export async function riderIdForUser(userId) {
  const { rows } = await pool.query("SELECT id FROM riders WHERE user_id = $1", [userId]);
  return rows[0]?.id ?? null;
}

export async function applyTransition(client, orderId, to, actor = "admin", riderId = null) {
  // FOR UPDATE locks the row until the transaction ends
  const { rows } = await client.query("SELECT id, status FROM orders WHERE id = $1 FOR UPDATE", [orderId]);
  const order = rows[0];
  if (!order) throw new AppError(404, "Order not found");

  if (!canTransition(order.status, to)) {
    throw new AppError(409, `Cannot change status from '${order.status}' to '${to}'`);
  }
  if (actor === "admin" && SYSTEM_ONLY.has(to)) {
    throw new AppError(403, `'${to}' is set automatically by the system`);
  }

  const col = TIMESTAMP_COL[to];
  await client.query(
    `UPDATE orders SET status = $1, rider_id = COALESCE($3, rider_id)${col ? `, ${col} = now()` : ""}
     WHERE id = $2`,
    [to, orderId, riderId]
  );
  return order.status;
}

export async function transitionOrder(orderId, to, actor = "admin") {
  await withTransaction((client) => applyTransition(client, orderId, to, actor));
  return getOrder(orderId);
}

// Everything still in progress, plus the 20 most recent finished orders
export async function boardOrders() {
  const active = await pool.query(
    `${ORDER_SELECT} WHERE o.status IN ('placed','accepted','rider_assigned','picked_up')
     ORDER BY o.created_at DESC`
  );
  const finished = await pool.query(
    `${ORDER_SELECT} WHERE o.status IN ('delivered','cancelled')
     ORDER BY COALESCE(o.delivered_at, o.cancelled_at) DESC LIMIT 20`
  );
  return { orders: [...active.rows, ...finished.rows], counts: await statusSummary() };
}