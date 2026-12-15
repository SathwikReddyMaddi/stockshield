import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function Reports() {
  const [from, start] = useState(""),
    [to, end] = useState(""),
    [busy, set] = useState(false),
    d = useData("/analytics/overview");
  return (
    <>
      {d && <StockChart {...d} />}
      <div className="cluster">
        <label>
          Expired from
          <input
            type="date"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          Expired through
          <input type="date" value={to} onChange={(e) => end(e.target.value)} />
        </label>
        <button
          disabled={busy}
          onClick={async () => {
            set(true);
            try {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                await api.get("/reports/export", { responseType: "blob" }),
              );
              a.download = "wastage.csv";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            } catch (e) {
              notify(e.message);
            } finally {
              set(false);
            }
          }}
        >
          {busy ? "Exporting…" : "Export all CSV"}
        </button>
      </div>
      <br />
      <h3>Expired inventory on hand</h3>
      <Table
        from={from}
        to={to}
        path="/reports/wastage"
        cols={[
          "name",
          "batch_number",
          "quantity",
          "expiry_date",
          "value_paise",
        ]}
      />
    </>
  );
}
import StockChart from "../components/StockChart";
import { useData } from "../hooks/useData";
