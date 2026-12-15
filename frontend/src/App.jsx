import React, { useState, useEffect } from "react";
import { Routes, Route, NavLink, Navigate } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  Boxes,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  Truck,
  Bell,
  ChartColumn,
  Users,
  LogOut,
} from "lucide-react";
import { Auth } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import { api, save, session } from "./api/authApi";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Batches from "./pages/Batches";
import StockIn from "./pages/StockIn";
import StockOut from "./pages/StockOut";
import Suppliers from "./pages/Suppliers";
import ExpiryAlerts from "./pages/ExpiryAlerts";
import Reports from "./pages/Reports";
import Administration from "./pages/Administration";
const manage = ["admin", "manager"],
  all = [...manage, "staff"];
const routes = [
  ["/", Dashboard, LayoutDashboard, all],
  ["/products", Products, Boxes, all],
  ["/batches", Batches, Layers, all],
  ["/stock-in", StockIn, ArrowDownLeft, manage],
  ["/stock-out", StockOut, ArrowUpRight, all],
  ["/suppliers", Suppliers, Truck, manage],
  ["/expiry-alerts", ExpiryAlerts, Bell, all],
  ["/reports", Reports, ChartColumn, manage],
  ["/administration", Administration, Users, ["admin"]],
];
export default function App() {
  const [user, set] = useState(session()?.user),
    [msg, toast] = useState("");
  useEffect(() => {
    let timer;
    window.addEventListener("auth", () => set(session()?.user));
    window.addEventListener("toast", (e) => {
      toast(e.detail);
      clearTimeout(timer);
      timer = setTimeout(() => toast(""), 4500);
    });
  }, []);
  return (
    <Auth.Provider value={user}>
      {msg && <div role="alert">{msg}</div>}
      {!user ? (
        <Login />
      ) : (
        <div className="shell">
          <aside>
            <strong>
              <ShieldCheck />
              StockShield
            </strong>
            <nav>
              {routes.map(
                ([path, P, Icon, roles]) =>
                  roles.includes(user.role) && (
                    <NavLink key={path} to={path}>
                      <Icon size={18} />
                      {path === "/"
                        ? "Dashboard"
                        : path.slice(1).replaceAll("-", " ")}
                    </NavLink>
                  ),
              )}
            </nav>
            <button
              onClick={async () => {
                try {
                  await api.post("/auth/logout");
                } catch {}
                save(null);
              }}
            >
              <LogOut size={16} /> Sign out
            </button>
          </aside>
          <main>
            <header>
              <small>INVENTORY / WORKSPACE</small>
              <span>
                {user.name} · {user.role}
              </span>
            </header>
            <Routes>
              {routes.map(([path, P, Icon, roles]) => (
                <Route
                  path={path}
                  key={path}
                  element={
                    <ProtectedRoute roles={roles}>
                      <h1>
                        {path === "/"
                          ? "Inventory overview"
                          : path.slice(1).replaceAll("-", " ")}
                      </h1>
                      <P />
                    </ProtectedRoute>
                  }
                />
              ))}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>
      )}
    </Auth.Provider>
  );
}
