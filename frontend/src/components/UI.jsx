import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUpDown, CheckCircle2, Search } from "lucide-react";
import { options } from "../api/productApi";
import { notify } from "../hooks/useData";
import { money } from "../api/inventoryApi";
import ExpiryBadge from "./ExpiryBadge";
import {
  Modal,
  EmptyState,
  Pagination,
  Skeleton,
  Button,
  Input,
  Textarea,
  Tabs,
  ConfirmDialog,
  useDebounce,
} from "./ui/index.jsx";
export const label = (k) =>
  ({
    days: "Expiry status",
    value_paise: "Value",
    category_id: "Category",
    unit_cost_paise: "Unit cost (paise)",
    batch_stock_id: "Stock ID",
    stock_id: "Stock ID",
    sku: "SKU",
  })[k] || k.replace(/_id$/, "").replaceAll("_", " ");
export function useRows(path, rev = 0) {
  const [data, set] = useState();
  useEffect(() => {
    let live = true;
    set(undefined);
    if (path)
      options(path.slice(1))
        .then((r) => live && set(r))
        .catch((e) => {
          if (live) {
            notify(e.message);
            set(null);
          }
        });
    return () => {
      live = false;
    };
  }, [path, rev]);
  return data;
}
export function Select({ name, path, defaultValue, ...props }) {
  const items = useRows("/" + path),
    [s, set] = useState("");
  const search = ["products", "suppliers"].includes(path);
  if (!items)
    return (
      <>
        <Skeleton />
        <select required aria-label={name} name={name}>
          <option value="">Waiting for options</option>
        </select>
      </>
    );
  return (
    <div>
      {search && (
        <Input
          aria-label={"Find " + path}
          type="search"
          placeholder={"Filter " + path + "…"}
          value={s}
          onChange={(e) => {
            set(e.target.value);
            props.onChange?.({ target: { value: "" } });
          }}
        />
      )}
      <select
        required
        key={s}
        aria-label={label(name)}
        name={name}
        defaultValue={s ? "" : defaultValue}
        {...props}
      >
        <option value="">Select {label(name)}</option>
        {items
          .filter((x) =>
            (x.name + " " + (x.sku || ""))
              .toLowerCase()
              .includes(s.toLowerCase()),
          )
          .map((i) => (
            <option key={i.id} value={i.id}>
              {i.name} · {i.id}
            </option>
          ))}
      </select>
    </div>
  );
}
export function Form({ fields, submit, title, button = "Save", initial = {} }) {
  const [busy, set] = useState(false),
    [done, finish] = useState(0),
    [pending, ask] = useState(),
    [err, error] = useState("");
  const id = React.useId();
  async function send(el, d) {
    set(true);
    error("");
    try {
      await submit(d);
      notify("Saved successfully");
      el.reset();
      finish((n) => n + 1);
    } catch (e) {
      error(e.message);
    } finally {
      set(false);
    }
  }
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const el = e.currentTarget,
          d = Object.fromEntries(new FormData(el));
        for (const k in d)
          if (["number", "signed"].includes(fields[k]) || k.endsWith("_id"))
            d[k] = Number(d[k]);
        if (fields.stock_id || fields.file || fields.unit_cost_paise)
          ask([el, d]);
        else send(el, d);
      }}
    >
      <h3>{title}</h3>
      <div className="fields" key={done}>
        {Object.entries(fields).map(([k, t]) => (
          <div key={k}>
            <label htmlFor={id + k}>{label(k)}</label>
            {k.endsWith("_id") && t !== "number" ? (
              <Select name={k} id={id + k} path={t} defaultValue={initial[k]} />
            ) : Array.isArray(t) ? (
              <select id={id + k} name={k}>
                {t.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            ) : k === "reason" ? (
              <Textarea required id={id + k} name={k} />
            ) : (
              <Input
                id={id + k}
                required
                name={k}
                aria-describedby={id}
                minLength={k === "password" ? 10 : undefined}
                type={t === "signed" ? "number" : t}
                defaultValue={initial[k]}
                min={
                  t === "number"
                    ? ["reorder_level", "unit_cost_paise"].includes(k)
                      ? 0
                      : 1
                    : undefined
                }
                accept={t === "file" ? ".csv" : undefined}
              />
            )}
            <small>
              {
                {
                  unit_cost_paise: "Enter whole paise. ₹1 equals 100 paise.",
                  batch_number: "Use the lot code on the package.",
                  expiry_date: "Use the printed expiry date.",
                  password: "At least 10 characters.",
                }[k]
              }
            </small>
          </div>
        ))}
      </div>
      <div id={id} role="status">
        {err}
      </div>
      <Button loading={busy}>{button}</Button>
      {done > 0 && (
        <span className="success" key={done}>
          <CheckCircle2 /> Saved
        </span>
      )}
      {pending && (
        <ConfirmDialog
          title={title + "?"}
          close={() => ask(null)}
          confirm={() => send(...pending)}
        />
      )}
    </form>
  );
}
export function Table({ path, cols, actions, rev = 0, from = "", to = "" }) {
  const [page, set] = useState(1),
    [size, resize] = useState(10),
    [row, pick] = useState(),
    [sort, order] = useState([]),
    [filter, choose] = useState("All"),
    [group, select] = useState("");
  const query = new URLSearchParams(useLocation().search).get("q") || "";
  const [s, search] = useState(query),
    q = useDebounce(s.toLowerCase());
  const batches = path === "/batches",
    products = path === "/products";
  const skus = useRows(batches ? "/products" : null, rev);
  const skuMap = React.useMemo(
    () => new Map(skus?.map((x) => [x.id, x.sku])),
    [skus],
  );
  const data = useRows(path, rev),
    groups = useRows(
      products ? "/categories" : batches ? "/suppliers" : null,
      rev,
    );
  useEffect(() => search(query), [query]);
  useEffect(() => set(1), [q, group, filter, from, to]);
  const field = products ? "category_id" : "supplier_id";
  const show = (r, k) =>
    k === "days" ? (
      <ExpiryBadge days={r[k]} />
    ) : k.endsWith("paise") ? (
      money(r[k])
    ) : k === field && groups ? (
      groups.find((g) => g.id === r[k])?.name || r[k]
    ) : typeof r[k] === "boolean" ? (
      r[k] ? (
        "Yes"
      ) : (
        "No"
      )
    ) : (
      String(r[k] ?? "—")
    );
  const filtered = React.useMemo(() => {
    const [k, dir] = sort;
    const list = (data || []).filter(
      (x) =>
        (!group || x[field] === +group) &&
        (!from || x.expiry_date >= from) &&
        (!to || x.expiry_date <= to) &&
        (!q ||
          [...Object.values(x), skuMap.get(x.product_id)]
            .join(" ")
            .toLowerCase()
            .includes(q)) &&
        {
          All: true,
          Expired: x.days < 0,
          "Due soon": x.days >= 0 && x.days <= 30,
          Safe: x.days > 30,
          Blocked: x.blocked,
        }[filter],
    );
    return k
      ? list.sort(
          (a, b) =>
            dir *
            String(a[k]).localeCompare(String(b[k]), "en", { numeric: true }),
        )
      : list;
  }, [data, sort, q, filter, field, group, from, to, skuMap]);
  const reset = () => {
    search("");
    choose("All");
    select("");
    set(1);
  };
  if (data === null)
    return (
      <EmptyState
        title="Could not load records"
        action={<button onClick={() => location.reload()}>Retry</button>}
      />
    );
  if (!data) return <Skeleton />;
  return (
    <section className="panel gridPanel">
      <div className="cluster tools">
        <Input
          type="search"
          placeholder={batches ? "Scan batch, SKU or name…" : "Search records…"}
          aria-label="Search records"
          value={s}
          onChange={(e) => search(e.target.value)}
        />
        {groups && (
          <select
            aria-label={field}
            value={group}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">
              {products ? "All categories" : "All suppliers"}
            </option>
            {groups.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        )}
        {batches && (
          <Tabs
            value={filter}
            change={choose}
            items={["All", "Expired", "Due soon", "Safe", "Blocked"]}
          />
        )}
      </div>
      {filtered.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {cols.map((k) => (
                  <th key={k}>
                    <button
                      className="ghost"
                      onClick={() => order([k, sort[0] === k ? -sort[1] : 1])}
                    >
                      {label(k)}
                      {sort[0] === k ? (
                        sort[1] > 0 ? (
                          " ↑"
                        ) : (
                          " ↓"
                        )
                      ) : (
                        <ArrowUpDown size={13} />
                      )}
                    </button>
                  </th>
                ))}
                {actions && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.slice((page - 1) * size, page * size).map((r, i) => (
                <tr
                  key={i}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.target === e.currentTarget && e.key === "Enter")
                      pick(r);
                  }}
                  onClick={() => pick(r)}
                >
                  {cols.map((k) => (
                    <td key={k}>{show(r, k)}</td>
                  ))}
                  {actions && (
                    <td onClick={(e) => e.stopPropagation()}>{actions(r)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={data.length ? "No matching records" : "No records yet"}
          action={
            data.length ? (
              <Button variant="secondary" onClick={reset}>
                Clear search
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => location.reload()}>
                Refresh records
              </Button>
            )
          }
        />
      )}
      <Pagination
        page={page}
        set={set}
        total={filtered.length}
        size={size}
        resize={resize}
      />
      {row && (
        <Modal
          drawer
          title={row.name || "Record details"}
          close={() => pick(null)}
        >
          {Object.keys(row).map((k) => (
            <p className="row detail" key={k}>
              {label(k)}
              <b>{show(row, k)}</b>
            </p>
          ))}
        </Modal>
      )}
    </section>
  );
}
