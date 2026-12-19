# Delivery Management Console

Admin panel for a food/grocery delivery company (BERAM Pvt Ltd, Round 2 assignment). Admins manage orders, orders are auto-assigned to the nearest free rider, and riders move live on a map. All rules are enforced on the server.

- **Live app:** https://frontend-wine-eta.vercel.app
- **API:** https://beram-delivery-console.onrender.com
- **Demo video:** https://drive.google.com/file/d/1M6On87s9wC1pcuGnCSAwFtLzzRmE4qm6/view?usp=sharing

> The backend runs on Render's free plan and sleeps after inactivity. If the first load is slow, wait up to a minute and refresh.

## Demo logins

| Role  | Email            | Password   |
|-------|------------------|------------|
| Admin | admin@demo.com   | Admin@123  |
| Rider | rider1@demo.com  | Rider@123  |

Riders are `rider1@demo.com` to `rider10@demo.com`, all with `Rider@123`.

## Tech stack

Node.js + Express, PostgreSQL (`pg`, plain SQL), JWT + bcrypt, zod validation. React (Vite) + react-leaflet with OpenStreetMap. Polling for live updates. Backend and database on Render, frontend on Vercel.

## Features

- **Roles:** Admin and Rider. Every API except login needs a JWT, and role checks run on the server.
- **Orders:** create, list, view. Input is validated (store, customer lat/lng, amount).
- **Status machine:** `placed → accepted → rider_assigned → picked_up → delivered`. Steps cannot be skipped. Cancel is allowed only from `placed` or `accepted`.
- **Auto-assign:** accepting an order assigns the nearest free rider (Haversine distance to the store).
- **Rider limit:** a rider holds at most 2 active orders. If nobody is free, the order waits as `accepted` and a background job retries.
- **Auto-cancel:** orders not accepted within 2 minutes are cancelled by a server job.
- **Rider movement:** a server-side tick moves each busy rider every second, first to the store and then to the customer. `picked_up` and `delivered` are set automatically on arrival. Nothing is simulated in the browser.
- **Admin dashboard:** orders grouped by status (live), accept/cancel buttons, live map with all riders, click a rider to see their orders.
- **Rider page:** the logged-in rider sees only their own orders and status.

## How the key rules work

- `backend/src/services/orderStatus.js`: one map of allowed transitions, the single source of truth.
- `backend/src/services/orderService.js`: every status change goes through `applyTransition`, which locks the order row (`SELECT ... FOR UPDATE`) inside a transaction before checking the rule.
- `backend/src/services/assignService.js`: accept and assign run in one transaction under a Postgres advisory lock, so concurrent accepts cannot push a rider past 2 orders.
- `backend/src/services/simulation.js`: the 1-second movement tick. Position and status change commit together.
- `backend/src/jobs/`: auto-cancel (one atomic `UPDATE`), retry of waiting orders, and the simulation scheduler.

## Run locally

Requirements: Node 20+, PostgreSQL 14+ (or Docker).

```bash
# 1. Database (Docker example)
docker run --name beram-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=beram -p 5433:5432 -d postgres:16

# 2. Backend
cd backend
cp .env.example .env        # then fill in the values
npm install
npm run seed                # creates tables + 1 admin, 10 riders, 5 stores, 200 orders
npm run dev                 # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables

`backend/.env`

```
PORT=4000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgres://postgres:postgres@localhost:5433/beram
DB_SSL=false
JWT_SECRET=<long random string>
# optional
SIM_SPEED_MPS=60            # rider speed in metres per second
AUTO_CANCEL_SECONDS=120
```

`frontend/.env`

```
VITE_API_URL=http://localhost:4000
```

### Seed script

`npm run seed` (in `backend/`) drops and recreates all tables, then inserts 5 stores, 10 riders with locations, and 200 orders across all statuses. To seed a hosted database, run it with that database's URL and `DB_SSL=true`.

The seeded orders in progress start moving as soon as the server runs, so reseed before a demo. Orders left in `placed` are auto-cancelled after 2 minutes.

## Tests

```bash
cd backend && npm test
```

Covers the status rules, the nearest-rider choice with the 2-order limit, and the movement math.

## API summary

| Method | Path | Role | Purpose |
|--------|------|------|---------|
| POST | /auth/login | public | Get a JWT |
| GET | /auth/me | any | Current user |
| POST | /orders | admin | Create order |
| GET | /orders, /orders/board, /orders/summary | admin | List / board / counts |
| GET | /orders/:id | admin, owning rider | Order details |
| POST | /orders/:id/accept | admin | Accept and auto-assign |
| POST | /orders/:id/cancel | admin | Cancel (placed/accepted only) |
| GET | /orders/mine | rider | Own orders |
| GET | /riders, /riders/:id/orders | admin | Riders and their orders |
| GET | /riders/me | rider | Own profile |
| GET | /stores | any | Stores |
