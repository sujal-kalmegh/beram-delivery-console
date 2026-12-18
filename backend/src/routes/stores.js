import { Router } from "express";
import pool from "../db/pool.js";
import { wrap } from "../middleware/validate.js";

const router = Router();

router.get("/", wrap(async (req, res) => {
  const { rows } = await pool.query("SELECT id, name, lat, lng FROM stores ORDER BY id");
  res.json(rows);
}));

export default router;