import { Router } from "express";
import pool from "../db/pool.js";
import { wrap } from "../middleware/validate.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/", requireRole("admin"), wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, u.name, r.lat, r.lng, COUNT(o.id)::int AS active_orders
     FROM riders r
     JOIN users u ON u.id = r.user_id
     LEFT JOIN orders o ON o.rider_id = r.id AND o.status IN ('rider_assigned', 'picked_up')
     GROUP BY r.id, u.name ORDER BY r.id`
  );
  res.json(rows);
}));

export default router;