import React from "react";
import { Form } from "../components/UI";
import { api, save } from "../api/authApi";
import { ShieldCheck } from "lucide-react";
export default function Login() {
  return (
    <div className="login">
      <div>
        <strong>
          <ShieldCheck /> StockShield
        </strong>
        <Form
          title="Sign in to inventory"
          fields={{ email: "email", password: "password" }}
          button="Sign in"
          submit={async (d) => save(await api.post("/auth/login", d))}
        />
      </div>
    </div>
  );
}
