import React from "react";
import { Form } from "../components/UI";
import { move } from "../api/inventoryApi";
export default function StockIn() {
  return (
    <Form
      title="Receive a batch"
      button="Receive stock"
      fields={{
        product_id: "products",
        supplier_id: "suppliers",
        location_id: "locations",
        batch_number: "text",
        expiry_date: "date",
        quantity: "number",
        unit_cost_paise: "number",
      }}
      submit={(d) => move("stock-in", d, crypto.randomUUID())}
    />
  );
}
