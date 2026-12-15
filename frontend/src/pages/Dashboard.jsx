import React from "react";
import { useData } from "../hooks/useData";
import { money } from "../api/inventoryApi";
import StockChart from "../components/StockChart";
import { Table } from "../components/UI";
export default function Dashboard() {
  const d = useData("/analytics/overview");
  if (!d)
    return <p>{d === null ? "Dashboard unavailable" : "Loading overview…"}</p>;
  return (
    <>
      <div className="stats">
        {[
          ["Stock value", money(d.value)],
          ["Due in 7 days", d.week],
          ["Due in 30 days", d.month],
          ["Low stock", d.low],
          ["Loss this month", money(d.loss)],
        ].map(([k, n]) => (
          <article key={k}>
            <small>{k}</small>
            <h2>{n}</h2>
          </article>
        ))}
      </div>
      <StockChart {...d} />
      <h3>Expiry watch</h3>
      <Table
        path="/alerts/expiry?size=15"
        cols={["name", "batch_number", "quantity", "expiry_date", "days"]}
      />
    </>
  );
}
