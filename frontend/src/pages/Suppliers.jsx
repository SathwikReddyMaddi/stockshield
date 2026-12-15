import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function Suppliers() {
  const [r, set] = useState(0);
  return (
    <>
      <Form
        title="New supplier"
        fields={{ name: "text", email: "email", phone: "tel" }}
        submit={async (d) => {
          await api.post("/suppliers", d);
          set(r + 1);
        }}
      />
      <Table
        rev={r}
        path="/suppliers"
        cols={["id", "name", "email", "phone"]}
      />
      <Form
        title="New location"
        fields={{ name: "text", address: "text" }}
        submit={async (d) => {
          await api.post("/locations", d);
          set(r + 1);
        }}
      />
      <Table rev={r} path="/locations" cols={["id", "name", "address"]} />
    </>
  );
}
