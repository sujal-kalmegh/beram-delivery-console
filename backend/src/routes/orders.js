import { Router } from "express";
import { z } from "zod";
import { requireRole } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";
import { STATUSES } from "../services/orderStatus.js";
import { AppError } from "../utils/AppError.js";
import * as orders from "../services/orderService.js";
import { acceptOrder } from "../services/assignService.js";

const router = Router();

const createSchema = z
  .object({
    store_id: z.number().int().positive(),
    customer_name: z.string().trim().min(1).max(100),
    customer_lat: z.number().min(-90).max(90),
    customer_lng: z.number().min(-180).max(180),
    amount: z.number().positive().max(100000),
  })
  .strict(); // unknown fields are rejected

const idParams = z.object({ id: z.coerce.number().int().positive() });
const listQuery = z.object({
  status: z.enum(STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
const statusBody = z.object({ status: z.enum(STATUSES) }).strict();

// ---- Fixed paths first (they must come before /:id) ----

router.post("/", requireRole("admin"), validate(createSchema), wrap(async (req, res) => {
  res.status(201).json(await orders.createOrder(req.valid.body));
}));

router.get("/", requireRole("admin"), validate(listQuery, "query"), wrap(async (req, res) => {
  res.json(await orders.listOrders(req.valid.query));
}));

router.get("/summary", requireRole("admin"), wrap(async (req, res) => {
  res.json(await orders.statusSummary());
}));

router.get("/board", requireRole("admin"), wrap(async (req, res) => {
  res.json(await orders.boardOrders());
}));

// Rider: only their own orders
router.get("/mine", requireRole("rider"), validate(listQuery, "query"), wrap(async (req, res) => {
  const riderId = await orders.riderIdForUser(req.user.id);
  if (!riderId) throw new AppError(404, "Rider profile not found");
  res.json(await orders.listOrders({ ...req.valid.query, riderId }));
}));

// ---- Routes with an :id parameter last ----

router.get("/:id", validate(idParams, "params"), wrap(async (req, res) => {
  const order = await orders.getOrder(req.valid.params.id);
  if (req.user.role === "rider") {
    const riderId = await orders.riderIdForUser(req.user.id);
    if (order.rider_id !== riderId) throw new AppError(403, "Not your order");
  }
  res.json(order);
}));

// Accept goes through auto-assign
router.post("/:id/accept", requireRole("admin"), validate(idParams, "params"), wrap(async (req, res) => {
  res.json(await acceptOrder(req.valid.params.id));
}));

router.post("/:id/cancel", requireRole("admin"), validate(idParams, "params"), wrap(async (req, res) => {
  res.json(await orders.transitionOrder(req.valid.params.id, "cancelled"));
}));

// Generic route, handy for showing that the rules reject skipped steps
router.patch("/:id/status", requireRole("admin"), validate(idParams, "params"), validate(statusBody), wrap(async (req, res) => {
  const { id } = req.valid.params;
  const { status } = req.valid.body;
  // accepting must always go through auto-assign
  res.json(status === "accepted" ? await acceptOrder(id) : await orders.transitionOrder(id, status));
}));

export default router;