export const STATUSES = ["placed", "accepted", "rider_assigned", "picked_up", "delivered", "cancelled"];

// Each status lists the only statuses it may move to. Anything else is rejected.
const NEXT = {
  placed: ["accepted", "cancelled"],
  accepted: ["rider_assigned", "cancelled"],
  rider_assigned: ["picked_up"],
  picked_up: ["delivered"],
  delivered: [],
  cancelled: [],
};

// Set by the server itself (auto-assign, rider simulation), never by an admin request.
export const SYSTEM_ONLY = new Set(["rider_assigned", "picked_up", "delivered"]);

export const canTransition = (from, to) => (NEXT[from] || []).includes(to);