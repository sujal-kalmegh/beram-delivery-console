import pool from "../db/pool.js";

export async function cancelExpiredOrders() {
  const seconds = Number(process.env.AUTO_CANCEL_SECONDS) || 120;
  // One atomic statement. The WHERE re-checks status='placed', so an order that was
  // accepted a moment earlier is never cancelled (Postgres re-checks the row after any lock wait).
  const { rows } = await pool.query(
    `UPDATE orders SET status = 'cancelled', cancelled_at = now()
     WHERE status = 'placed' AND created_at < now() - make_interval(secs => $1)
     RETURNING id`,
    [seconds]
  );
  if (rows.length) console.log(`[auto-cancel] cancelled orders: ${rows.map((r) => r.id).join(", ")}`);
}