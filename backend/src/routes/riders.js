import { Router } from "express";
import { z } from "zod";
import { AppError } from "../utils/AppError.js";
import pool from "../db/pool.js";
import { wrap, validate } from "../middleware/validate.js";
import { requireRole } from "../middleware/auth.js";
import * as orders from "../services/orderService.js";

const router = Router();

const idParams = z.object({ id: z.coerce.number().int().positive() });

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

router.get("/:id/orders", requireRole("admin"), validate(idParams, "params"), wrap(async (req, res) => {
  res.json(await orders.listOrders({ riderId: req.valid.params.id, limit: 20, offset: 0 }));
}));
router.get("/me", requireRole("rider"), wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, u.name, r.lat, r.lng, COUNT(o.id)::int AS active_orders
     FROM riders r
     JOIN users u ON u.id = r.user_id
     LEFT JOIN orders o ON o.rider_id = r.id AND o.status IN ('rider_assigned', 'picked_up')
     WHERE r.user_id = $1
     GROUP BY r.id, u.name`,
    [req.user.id]
  );
  if (!rows[0]) throw new AppError(404, "Rider profile not found");
  res.json(rows[0]);
}));
export default router;