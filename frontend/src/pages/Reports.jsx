import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function Reports() {
  return (
    <>
      <button
        onClick={async () => {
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
          }
        }}
      >
        Export CSV
      </button>
      <h3>Expired inventory on hand</h3>
      <Table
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
