import { cancelExpiredOrders } from "./autoCancel.js";
import { assignWaitingOrders } from "../services/assignService.js";
import { simulateTick } from "../services/simulation.js";

function every(name, ms, fn) {
  let running = false; // skip a tick if the previous run is still going
  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await fn();
    } catch (err) {
      console.error(`[job:${name}]`, err.message);
    } finally {
      running = false;
    }
  }, ms);
}

export function startJobs() {
  every("auto-cancel", 5000, cancelExpiredOrders);
  every("assign-waiting", 3000, assignWaitingOrders);
  every("rider-sim", 1000, simulateTick);
}