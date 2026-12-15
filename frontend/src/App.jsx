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
const Login = React.lazy(() => import("./pages/Login"));
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const Products = React.lazy(() => import("./pages/Products"));
const Batches = React.lazy(() => import("./pages/Batches"));
const StockIn = React.lazy(() => import("./pages/StockIn"));
const StockOut = React.lazy(() => import("./pages/StockOut"));
const Suppliers = React.lazy(() => import("./pages/Suppliers"));
const ExpiryAlerts = React.lazy(() => import("./pages/ExpiryAlerts"));
const Reports = React.lazy(() => import("./pages/Reports"));
const Administration = React.lazy(() => import("./pages/Administration"));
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
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Search, Sun, Moon, Menu, PanelLeft, ChevronRight } from "lucide-react";
import {
  Logo,
  PageHeader,
  Modal,
  Toast,
  Tooltip,
  EmptyState,
  Skeleton,
  useDebounce,
  ConfirmDialog,
} from "./components/ui/index.jsx";
import { useData } from "./hooks/useData";
import { options } from "./api/productApi";
const nameOf = (p) =>
  p === "/"
    ? "Dashboard"
    : p
        .slice(1)
        .replaceAll("-", " ")
        .replace(/\b\w/g, (x) => x.toUpperCase());
function Palette({ close, links }) {
  const [s, set] = useState(""),
    [items, fill] = useState([]);
  const q = useDebounce(s.trim().toLowerCase());
  useEffect(() => {
    let live = true;
    if (q)
      Promise.all([options("products"), options("batches")])
        .then(([p, b]) => {
          if (live)
            fill(
              [
                ...p.map((x) => ["products", x.sku, x.name]),
                ...b.map((x) => ["batches", x.batch_number, x.name]),
              ]
                .filter((x) => x.join(" ").toLowerCase().includes(q))
                .slice(0, 10),
            );
        })
        .catch(() => fill([]));
    return () => {
      live = false;
    };
  }, [q]);
  return (
    <Modal title="Quick search" close={close}>
      <input
        autoFocus
        aria-label="Find pages, products or lots"
        placeholder="Search pages, products or lots…"
        value={s}
        onChange={(e) => set(e.target.value)}
      />
      {links
        .filter(([p]) => nameOf(p).toLowerCase().includes(q))
        .map(([p, P, I]) => (
          <Link key={p} to={p} onClick={close}>
            <I />
            {nameOf(p)}
          </Link>
        ))}
      {q &&
        items.map(([p, id, name], i) => (
          <Link
            key={i}
            to={"/" + p + "?q=" + encodeURIComponent(id)}
            onClick={close}
          >
            {name} · {id}
          </Link>
        ))}
    </Modal>
  );
}
function Workspace({ user }) {
  const { pathname } = useLocation(),
    go = useNavigate();
  const [modal, show] = useState(""),
    [mini, fold] = useState(false);
  const close = () => show("");
  const links = routes.filter((x) => x[3].includes(user.role));
  const alerts = useData("/alerts/expiry?size=1", pathname);
  const title = nameOf(pathname);
  useEffect(() => {
    const fn = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) show("search");
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const avatar = (
    <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
  );
  const side = (
    <>
      <Logo />
      <nav>
        {[
          ["Workspace", routes.slice(0, 3)],
          ["Operations", routes.slice(3, 6)],
          ["Insights", routes.slice(6)],
        ].map(([section, list]) => (
          <React.Fragment key={section}>
            <small>{section}</small>
            {list
              .filter((x) => links.includes(x))
              .map(([p, P, I]) => (
                <NavLink key={p} title={nameOf(p)} to={p} onClick={close}>
                  <I />
                  <span>{nameOf(p)}</span>
                </NavLink>
              ))}
          </React.Fragment>
        ))}
      </nav>
      <div className="account">
        {avatar}
        <span>
          {user.name}
          <small>{user.role}</small>
        </span>
        <button
          className="ghost"
          title="Sign out"
          aria-label="Sign out"
          onClick={() => show("logout")}
        >
          <LogOut />
        </button>
      </div>
    </>
  );
  const denied = routes.some((x) => x[0] === pathname && !links.includes(x));
  return (
    <div className={"shell " + (mini ? "mini" : "")}>
      <aside>{side}</aside>
      <div className="workspace">
        <header>
          <button
            className="ghost desktop"
            aria-label="Toggle sidebar"
            onClick={() => fold(!mini)}
          >
            <PanelLeft />
          </button>
          <button
            className="ghost mobile"
            aria-label="Open navigation"
            onClick={() => show("nav")}
          >
            <Menu />
          </button>
          <div className="crumb">
            Workspace <ChevronRight size={15} /> <b>{title}</b>
          </div>
          <button
            className="secondary search"
            aria-label="Quick search"
            onClick={() => show("search")}
          >
            <Search />
            <span>Search workspace</span>
            <kbd>⌘ K</kbd>
          </button>
          <Tooltip text="Active expiry alerts">
            <button
              className="ghost bell"
              aria-label={"Active expiry alerts " + (alerts?.total ?? "")}
              onClick={() => go("/expiry-alerts")}
            >
              <Bell />
              {!!alerts?.total && <sup>{alerts.total}</sup>}
            </button>
          </Tooltip>
          <Theme />
          <button
            className="ghost"
            aria-label="Profile"
            onClick={() => show("profile")}
          >
            {avatar}
          </button>
        </header>
        <main key={pathname}>
          {denied ? (
            <Missing denied />
          ) : (
            <Routes>
              {routes.map(([path, P, Icon, roles], i) => (
                <Route
                  path={path}
                  key={path}
                  element={
                    <ProtectedRoute roles={roles}>
                      {i > 0 && (
                        <PageHeader
                          title={nameOf(path)}
                          subtitle={
                            [
                              "",
                              "Browse your catalog and manage reorder levels.",
                              "Track lots, expiry dates and stock movement.",
                              "Record a delivery at its storage location.",
                              "Issue stock by earliest eligible expiry.",
                              "Manage supply partners and storage locations.",
                              "Review time-sensitive stock and reorder needs.",
                              "Review expiry exposure at acquisition cost.",
                              "Manage team access, warnings and activity.",
                            ][i]
                          }
                        />
                      )}
                      <P />
                    </ProtectedRoute>
                  }
                />
              ))}
              <Route path="*" element={<Missing />} />
            </Routes>
          )}
        </main>
      </div>
      {modal === "nav" && (
        <Modal title="Navigation" drawer close={close}>
          <div className="mobileNav">{side}</div>
        </Modal>
      )}
      {modal === "search" && <Palette links={links} close={close} />}
      {modal === "profile" && (
        <Modal title={user.name} close={close}>
          <p>
            {user.email} · {user.role}
          </p>
          <button onClick={() => show("logout")}>Sign out</button>
        </Modal>
      )}
      {modal === "logout" && (
        <ConfirmDialog
          title="Sign out of all sessions?"
          close={close}
          confirm={async () => {
            try {
              await api.post("/auth/logout");
            } catch {}
            save(null);
          }}
        />
      )}
    </div>
  );
}
function Missing({ denied }) {
  return (
    <EmptyState
      title={denied ? "Access denied" : "404 · Page not found"}
      action={<Link to="/">Return to dashboard</Link>}
    >
      <p>
        {denied
          ? "Your role does not have access to this page."
          : "Check the address or head back to your workspace."}
      </p>
    </EmptyState>
  );
}
function Theme() {
  const [dark, set] = useState(
    document.documentElement.dataset.theme === "dark",
  );
  return (
    <button
      className="ghost"
      aria-label="Toggle theme"
      title="Toggle theme"
      onClick={() => {
        let theme = dark ? "light" : "dark";
        localStorage.theme = theme;
        document.documentElement.dataset.theme = theme;
        set(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
document.documentElement.dataset.theme =
  localStorage.theme ||
  (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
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
      <Toast message={msg} />
      <React.Suspense fallback={<Skeleton />}>
        {user ? (
          <Workspace user={user} />
        ) : (
          <>
            <div className="theme">
              <Theme />
            </div>
            <Login />
          </>
        )}
      </React.Suspense>
    </Auth.Provider>
  );
}
