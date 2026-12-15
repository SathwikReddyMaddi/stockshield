import React, { useState, useEffect, useRef } from "react";
import { Select } from "../components/UI";
import { move } from "../api/inventoryApi";
import { api } from "../api/authApi";
import { notify } from "../hooks/useData";
export default function StockOut() {
  const [product_id, p] = useState(0),
    [location_id, l] = useState(0),
    [quantity, q] = useState(35),
    [result, set] = useState(),
    [busy, b] = useState(false);
  const key = useRef();
  const d = { product_id, location_id, quantity };
  useEffect(() => {
    key.current = crypto.randomUUID();
    set(null);
    let live = true;
    if (product_id && location_id && quantity > 0) {
      let t = setTimeout(
        () =>
          api
            .post("/inventory/preview", d)
            .then((r) => live && set(r))
            .catch((e) => live && notify(e.message)),
        180,
      );
      return () => {
        live = false;
        clearTimeout(t);
      };
    }
  }, [product_id, location_id, quantity]);
  return (
    <section className="panel">
      <h3>FEFO simulator</h3>
      <p>Preview the earliest eligible batches before issuing stock.</p>
      <fieldset disabled={busy}>
        <div className="fields">
          <Select
            name="product_id"
            path="products"
            onChange={(e) => p(+e.target.value)}
          />
          <Select
            name="location_id"
            path="locations"
            onChange={(e) => l(+e.target.value)}
          />
          <input
            aria-label="Units"
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => q(+e.target.value)}
          />
        </div>
        <input
          aria-label="Quantity slider"
          type="range"
          min="1"
          max="300"
          value={quantity}
          onChange={(e) => q(+e.target.value)}
        />
      </fieldset>
      {result && (
        <>
          <h3>
            {result.done ? "Issued" : "Preview"} · {quantity} units
          </h3>
          {result.allocations.map((a) => (
            <p className="line" key={a.batch_id}>
              {a.batch_number} · {a.expiry_date}
              <b>{a.quantity} units</b>
            </p>
          ))}
          {result.remaining > 0 && <p>Short by {result.remaining} units</p>}
        </>
      )}
      <button
        disabled={busy || !result || result.done || !!result.remaining}
        onClick={async () => {
          b(true);
          try {
            set({ ...(await move("stock-out", d, key.current)), done: true });
          } catch (e) {
            notify(e.message);
          } finally {
            b(false);
          }
        }}
      >
        Issue stock
      </button>
    </section>
  );
}
