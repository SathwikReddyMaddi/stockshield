import React, { useState } from "react";
import { api, save } from "../api/authApi";
import {
  Eye,
  EyeOff,
  Boxes,
  CalendarClock,
  ChartNoAxesCombined,
  ArrowRight,
} from "lucide-react";
import { Logo, Input, Button } from "../components/ui/index.jsx";
export default function Login() {
  const [visible, toggle] = useState(false),
    [busy, set] = useState(false),
    [slow, wait] = useState(false),
    [err, error] = useState(""),
    [role, pick] = useState("");
  async function login(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    set(true);
    error("");
    let id = setTimeout(() => wait(true), 2000);
    try {
      save(await api.post("/auth/login", d));
    } catch (e) {
      error(e.message);
    } finally {
      clearTimeout(id);
      wait(false);
      set(false);
    }
  }
  return (
    <div className="login">
      <section className="mesh">
        <Logo />
        <div>
          <small>INVENTORY INTELLIGENCE</small>
          <h1>
            Stay ahead
            <br />
            of expiry.
          </h1>
          <p>Protect every batch, from arrival to issue.</p>
          {[
            [Boxes, "Trace stock across locations"],
            [CalendarClock, "Use the earliest expiry first"],
            [ChartNoAxesCombined, "See what waste costs"],
          ].map(([I, t]) => (
            <div className="feature" key={t}>
              <i>
                <I />
              </i>
              {t}
            </div>
          ))}
        </div>
        <small>STOCKSHIELD &nbsp; / &nbsp; OPERATIONS</small>
      </section>
      <form className="panel" onSubmit={login}>
        <h1>Welcome back</h1>
        <p>Sign in to your inventory workspace.</p>
        <div key={role}>
          <label>
            Email address
            <Input
              name="email"
              required
              type="email"
              autoComplete="username"
              defaultValue={role ? role + "@stockshield.test" : ""}
              placeholder="you@company.com"
              aria-describedby="feedback"
            />
          </label>
          <label>
            Password
            <div className="password">
              <Input
                name="password"
                required
                autoComplete="current-password"
                defaultValue={role ? "DemoStock!42" : ""}
                type={visible ? "text" : "password"}
                placeholder="Enter your password"
                aria-describedby="feedback"
              />
              <button
                type="button"
                className="ghost"
                aria-label="Toggle password visibility"
                onClick={() => toggle(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
        </div>
        <p id="feedback" role="status">
          {err || (slow ? "Waking up the server, please wait…" : "")}
        </p>
        <Button loading={busy}>
          Sign in <ArrowRight />
        </Button>
        <hr />
        <p>Use a demo account</p>
        <div className="cluster">
          {["admin", "manager", "staff"].map((x) => (
            <Button
              type="button"
              key={x}
              variant={x === role ? "selected" : "secondary"}
              onClick={(e) => {
                pick(x);
                error("");
                e.currentTarget.form.email.value = x + "@stockshield.test";
                e.currentTarget.form.password.value = "DemoStock!42";
              }}
            >
              {x}
            </Button>
          ))}
        </div>
      </form>
    </div>
  );
}
