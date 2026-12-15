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
  const [confirm, ask] = useState(false);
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
            .catch((e) => live && (set({ failed: true }), notify(e.message))),
        180,
      );
      return () => {
        live = false;
        clearTimeout(t);
      };
    }
  }, [product_id, location_id, quantity]);
  async function issue() {
    b(true);
    try {
      set({ ...(await move("stock-out", d, key.current)), done: true });
    } catch (e) {
      notify(e.message);
    } finally {
      b(false);
    }
  }
  return (
    <div className="issue">
      <Card>
        <h3>Issue details</h3>
        <p>Select the product and source location.</p>
        <fieldset disabled={busy}>
          <label htmlFor="prod">Product</label>
          <Select
            id="prod"
            name="product_id"
            path="products"
            onChange={(e) => p(+e.target.value)}
          />
          <label htmlFor="loc">Location</label>
          <Select
            id="loc"
            name="location_id"
            path="locations"
            onChange={(e) => l(+e.target.value)}
          />
          <label htmlFor="qty">Quantity</label>
          <div className="step">
            <Button
              variant="secondary"
              aria-label="Decrease"
              onClick={() => q(Math.max(1, quantity - 1))}
            >
              −
            </Button>
            <Input
              id="qty"
              type="number"
              min="1"
              value={quantity || ""}
              onChange={(e) => q(+e.target.value)}
            />
            <Button
              variant="secondary"
              aria-label="Increase"
              onClick={() => q(quantity + 1)}
            >
              +
            </Button>
          </div>
          <Input
            type="range"
            min="1"
            max="300"
            aria-label="Quantity slider"
            value={quantity}
            onChange={(e) => q(+e.target.value)}
          />
        </fieldset>
        <Button
          loading={busy}
          disabled={
            !result || result.failed || result.done || !!result.remaining
          }
          onClick={() => ask(true)}
        >
          Issue {quantity} units <ArrowUpRight />
        </Button>
      </Card>
      <Card className="preview">
        <Badge>FIRST EXPIRED, FIRST OUT</Badge>
        <h2>
          {result?.done ? (
            <span className="success">
              <CheckCircle2 /> Stock issued
            </span>
          ) : (
            "FEFO preview"
          )}
        </h2>
        <p>
          Earliest eligible batches first. Each bar shows its share of the
          requested quantity.
        </p>
        {result?.failed ? (
          <p>Check the requested quantity and try again.</p>
        ) : result ? (
          <>
            {" "}
            {result.allocations.map((x, i) => (
              <div className="allocation" key={x.batch_id}>
                <div className="row">
                  <b>
                    {i + 1}. {x.batch_number}
                  </b>
                  <b>{x.quantity} units</b>
                </div>
                <small>Expires {x.expiry_date}</small>
                <div className="track">
                  <div style={{ width: (x.quantity / quantity) * 100 + "%" }} />
                </div>
              </div>
            ))}
            {!!result.remaining && (
              <Badge tone="danger">Short by {result.remaining} units</Badge>
            )}
          </>
        ) : product_id && location_id && quantity > 0 ? (
          <Skeleton />
        ) : (
          <EmptyState title="Ready to allocate">
            <p>Choose a product and location to preview the lots.</p>
          </EmptyState>
        )}
      </Card>
      {confirm && (
        <ConfirmDialog
          title={"Issue " + quantity + " units?"}
          close={() => ask(false)}
          confirm={issue}
        />
      )}
    </div>
  );
}
import {
  Button,
  Input,
  Card,
  ConfirmDialog,
  Badge,
  EmptyState,
  Skeleton,
} from "../components/ui/index.jsx";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
