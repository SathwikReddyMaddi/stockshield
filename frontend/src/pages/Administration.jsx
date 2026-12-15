import React, { useState } from "react";
import { api } from "../api/authApi";
import { Form, Table } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { notify } from "../hooks/useData";
export default function Administration() {
  const [r, set] = useState(0);
  const [confirm, ask] = useState();
  return (
    <>
      {confirm && (
        <ConfirmDialog
          title="Change this account’s access?"
          close={() => ask(null)}
          confirm={confirm}
        />
      )}
      <Form
        title="Create account"
        fields={{
          name: "text",
          email: "email",
          password: "password",
          role: ["staff", "manager", "admin"],
        }}
        submit={async (d) => {
          await api.post("/auth/register", d);
          set(r + 1);
        }}
      />
      <Table
        path="/users"
        rev={r}
        cols={["id", "name", "email", "role", "is_active"]}
        actions={(x) => (
          <button
            onClick={() =>
              ask(
                () => () =>
                  api
                    .patch("/users/" + x.id, { is_active: !x.is_active })
                    .then(() => set(r + 1))
                    .catch((e) => notify(e.message)),
              )
            }
          >
            {x.is_active ? "Disable" : "Enable"}
          </button>
        )}
      />
      <Form
        title="Expiry warning window"
        fields={{ days: "number" }}
        submit={(d) => api.patch("/settings", d)}
      />
      <h3>Audit log</h3>
      <Table
        rev={r}
        path="/audit"
        cols={["user_id", "action", "entity_id", "created_at"]}
      />
    </>
  );
}
import { ConfirmDialog } from "../components/ui/index.jsx";
