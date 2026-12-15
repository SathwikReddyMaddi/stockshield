import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function Products() {
  const [r, set] = useState(0),
    [edit, pick] = useState(null),
    [open, show] = useState(false),
    manager = useAuth().role !== "staff";
  return (
    <>
      {manager && (
        <>
          <div className="row">
            <button
              onClick={() => {
                pick(null);
                show(true);
              }}
            >
              + New product
            </button>
          </div>
          {open && (
            <Modal title="Product editor" close={() => show(false)}>
              <Form
                key={edit?.id || r}
                initial={edit || {}}
                title={edit ? "Edit " + edit.name : "New product"}
                fields={{
                  name: "text",
                  sku: "text",
                  category_id: "categories",
                  reorder_level: "number",
                }}
                submit={async (d) => {
                  await (edit
                    ? api.patch("/products/" + edit.id, d)
                    : api.post("/products", d));
                  show(false);
                  pick(null);
                  set(r + 1);
                }}
              />
            </Modal>
          )}
          <details>
            <summary>Import CSV or add a category</summary>
            <Form
              title="CSV · name,sku,category_id,reorder_level"
              fields={{ file: "file" }}
              submit={async (d) => {
                const f = new FormData();
                f.append("file", d.file);
                await api.post("/products/import", f);
                set(r + 1);
              }}
            />
            <Form
              title="Category"
              fields={{ name: "text" }}
              submit={async (d) => {
                await api.post("/categories", d);
                set(r + 1);
              }}
            />
          </details>
        </>
      )}
      <Table
        rev={r}
        path="/products"
        cols={["id", "name", "sku", "category_id", "reorder_level"]}
        actions={
          manager
            ? (x) => (
                <button
                  onClick={() => {
                    pick(x);
                    show(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  Edit
                </button>
              )
            : null
        }
      />
    </>
  );
}
import { Modal } from "../components/ui/index.jsx";
