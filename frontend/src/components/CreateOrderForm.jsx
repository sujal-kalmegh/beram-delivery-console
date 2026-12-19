import { useEffect, useState } from "react";
import { api } from "../api";

const rand = (min, max) => +(Math.random() * (max - min) + min).toFixed(6);

export default function CreateOrderForm({ onCreated }) {
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState({ store_id: "", customer_name: "", customer_lat: "21.1458", customer_lng: "79.0882", amount: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/stores").then((s) => {
      setStores(s);
      if (s[0]) setForm((f) => ({ ...f, store_id: String(s[0].id) }));
    }).catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/orders", {
        method: "POST",
        body: {
          store_id: Number(form.store_id),
          customer_name: form.customer_name,
          customer_lat: Number(form.customer_lat),
          customer_lng: Number(form.customer_lng),
          amount: Number(form.amount),
        },
      });
      setForm({ ...form, customer_name: "", amount: "" });
      onCreated();
    } catch (err) {
      // show the server's validation messages
      setError(err.details ? err.details.map((d) => `${d.field}: ${d.message}`).join(" | ") : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h3>New order</h3>
      <label>Store
        <select value={form.store_id} onChange={set("store_id")}>
          {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Customer name<input value={form.customer_name} onChange={set("customer_name")} /></label>
      <div className="row">
        <label>Latitude<input value={form.customer_lat} onChange={set("customer_lat")} /></label>
        <label>Longitude<input value={form.customer_lng} onChange={set("customer_lng")} /></label>
      </div>
      <button type="button" className="link" onClick={() => setForm({ ...form, customer_lat: String(rand(21.1, 21.2)), customer_lng: String(rand(79.04, 79.14)) })}>
        Random location
      </button>
      <label>Amount (₹)<input value={form.amount} onChange={set("amount")} /></label>
      {error && <p className="error">{error}</p>}
      <button disabled={busy}>{busy ? "Creating…" : "Create order"}</button>
    </form>
  );
}