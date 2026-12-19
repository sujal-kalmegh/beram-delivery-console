import "dotenv/config";
import app from "./app.js";
import { startJobs } from "./jobs/scheduler.js";

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
  startJobs();
}); 