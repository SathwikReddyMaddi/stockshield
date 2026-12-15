import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function ExpiryAlerts() {
  return (
    <>
      <Table
        path="/alerts/expiry"
        cols={["name", "batch_number", "quantity", "expiry_date", "days"]}
      />
      <h3>Low stock</h3>
      <Table
        path="/alerts/low-stock"
        cols={["name", "quantity", "reorder_level"]}
      />
    </>
  );
}
