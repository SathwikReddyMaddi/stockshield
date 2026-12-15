import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function BatchTable() {
  const [r, set] = useState(0),
    manager = useAuth().role !== "staff";
  const path = "/batches";
  const submit = (url) => async (d) => {
    await api.post(url, d);
    set(r + 1);
  };
  const [confirm, ask] = useState(null);
  const run = (url, d) =>
    ask(
      () => () =>
        api
          .patch(url, d)
          .then(() => set(r + 1))
          .catch((e) => notify(e.message)),
    );
  return (
    <>
      {confirm && (
        <ConfirmDialog
          title="Apply this stock change?"
          confirm={confirm}
          close={() => ask(null)}
        />
      )}
      <Table
        key={path}
        path={path}
        rev={r}
        cols={[
          "stock_id",
          "name",
          "batch_number",
          "location",
          "quantity",
          "expiry_date",
          "days",
          "blocked",
        ]}
        actions={
          manager
            ? (x) => (
                <button
                  onClick={() =>
                    run("/batches/" + x.id, { blocked: !x.blocked })
                  }
                >
                  {x.blocked ? "Unblock" : "Block"}
                </button>
              )
            : null
        }
      />
      <Form
        title="Request adjustment"
        fields={{
          batch_stock_id: "number",
          quantity_delta: "signed",
          reason: "text",
        }}
        submit={submit("/adjustments")}
      />
      {manager && (
        <>
          <Form
            title="Transfer to another location"
            fields={{
              stock_id: "number",
              location_id: "locations",
              quantity: "number",
            }}
            submit={submit("/inventory/transfer")}
          />
          <h3>Adjustment queue</h3>
          <Table
            path="/adjustments"
            rev={r}
            cols={["batch_stock_id", "quantity_delta", "reason", "status"]}
            actions={(x) =>
              x.status === "PENDING" &&
              ["APPROVED", "REJECTED"].map((status) => (
                <button
                  key={status}
                  onClick={() =>
                    run("/adjustments/" + x.id + "/approve", { status })
                  }
                >
                  {status === "APPROVED" ? "Approve" : "Reject"}
                </button>
              ))
            }
          />
        </>
      )}
      <h3>Movement ledger</h3>
      <Table
        path="/inventory/transactions"
        rev={r}
        cols={[
          "batch_stock_id",
          "transaction_type",
          "quantity",
          "performed_by",
          "created_at",
        ]}
      />
    </>
  );
}
import { ConfirmDialog } from "./ui/index.jsx";
