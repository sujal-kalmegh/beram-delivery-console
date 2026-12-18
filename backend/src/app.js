import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import { authenticate, requireRole } from "./middleware/auth.js";

const app = express();

// ...your allowedOrigins + cors(...) block stays here...
app.use(express.json());

app.get("/", (req, res) => res.json({ name: "Delivery Management Console API", health: "/health" }));
app.get("/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.use("/auth", authRoutes);

// Temporary routes to verify role checks. Remove in Phase 2.
app.get("/admin/ping", authenticate, requireRole("admin"), (req, res) => res.json({ ok: "admin" }));
app.get("/rider/ping", authenticate, requireRole("rider"), (req, res) => res.json({ ok: "rider" }));

app.use((req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Internal server error" : err.message });
});

export default app;