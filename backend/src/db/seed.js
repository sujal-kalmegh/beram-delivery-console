import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcrypt";
import pool from "./pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const STORES = [
  ["FreshMart Sitabuldi", 21.1498, 79.0806],
  ["QuickBasket Dharampeth", 21.1383, 79.0654],
  ["Spice Kitchen Sadar", 21.162, 79.082],
  ["GreenGrocer Manish Nagar", 21.0925, 79.061],
  ["Biryani House Wardhaman Nagar", 21.128, 79.118],
];
const RIDER_NAMES = ["Amit", "Rohan", "Sneha", "Vikram", "Pooja", "Arjun", "Neha", "Karan", "Priya", "Rahul"];
const CUSTOMERS = ["Aarav", "Diya", "Ishaan", "Meera", "Kabir", "Anaya", "Vivaan", "Tara", "Reyansh", "Kiara"];
const CENTER = { lat: 21.1458, lng: 79.0882 };

const rand = (min, max) => Math.random() * (max - min) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const jitter = (v, d) => +(v + rand(-d, d)).toFixed(6);
const minutesAgo = (m) => new Date(Date.now() - m * 60000);
const plusMin = (date, m) => new Date(date.getTime() + m * 60000);

// 200 orders across all statuses. Only 16 are active (max 2 per rider, 10 riders).
const PLAN = [
  ...Array(6).fill("placed"),
  ...Array(4).fill("accepted"),
  ...Array(8).fill("rider_assigned"),
  ...Array(8).fill("picked_up"),
  ...Array(150).fill("delivered"),
  ...Array(24).fill("cancelled"),
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

    const adminHash = await bcrypt.hash("Admin@123", 10);
    const riderHash = await bcrypt.hash("Rider@123", 10);

    await client.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
      ["Admin", "admin@demo.com", adminHash]
    );

    const stores = [];
    for (const [name, lat, lng] of STORES) {
      const { rows } = await client.query(
        "INSERT INTO stores (name, lat, lng) VALUES ($1, $2, $3) RETURNING id, lat, lng",
        [name, lat, lng]
      );
      stores.push(rows[0]);
    }

    const riderIds = [];
    for (let i = 0; i < RIDER_NAMES.length; i++) {
      const u = await client.query(
        "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'rider') RETURNING id",
        [RIDER_NAMES[i], `rider${i + 1}@demo.com`, riderHash]
      );
      const s = pick(stores);
      const r = await client.query(
        "INSERT INTO riders (user_id, lat, lng) VALUES ($1, $2, $3) RETURNING id",
        [u.rows[0].id, jitter(s.lat, 0.01), jitter(s.lng, 0.01)]
      );
      riderIds.push(r.rows[0].id);
    }

    let activeCount = 0;
    for (const status of PLAN) {
      const store = pick(stores);
      const isActive = status === "rider_assigned" || status === "picked_up";
      let created;
      if (status === "placed") created = minutesAgo(rand(0, 1));
      else if (status === "accepted" || isActive) created = minutesAgo(rand(5, 20));
      else created = minutesAgo(rand(60, 60 * 24 * 7));

      let riderId = null;
      let acceptedAt = null;
      let pickedUpAt = null;
      let deliveredAt = null;
      let cancelledAt = null;

      if (status !== "placed" && status !== "cancelled") acceptedAt = plusMin(created, 1);
      if (isActive) riderId = riderIds[activeCount++ % riderIds.length];
      if (status === "picked_up") pickedUpAt = plusMin(created, 3);
      if (status === "delivered") {
        riderId = pick(riderIds);
        pickedUpAt = plusMin(acceptedAt, rand(5, 12));
        deliveredAt = plusMin(pickedUpAt, rand(10, 30));
      }
      if (status === "cancelled") cancelledAt = plusMin(created, rand(1, 3));

      await client.query(
        `INSERT INTO orders
          (store_id, customer_name, customer_lat, customer_lng, amount, status, rider_id,
           created_at, accepted_at, picked_up_at, delivered_at, cancelled_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          store.id,
          pick(CUSTOMERS),
          jitter(CENTER.lat, 0.05),
          jitter(CENTER.lng, 0.05),
          +rand(150, 1800).toFixed(2),
          status,
          riderId,
          created,
          acceptedAt,
          pickedUpAt,
          deliveredAt,
          cancelledAt,
        ]
      );
    }

    await client.query("COMMIT");
    console.log("Seed complete: 1 admin, 10 riders, 5 stores, 200 orders");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Seed failed:", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();