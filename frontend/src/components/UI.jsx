import React, { useState, useEffect } from "react";
import { options } from "../api/productApi";
import { useData, notify } from "../hooks/useData";
import { money } from "../api/inventoryApi";
import ExpiryBadge from "./ExpiryBadge";
export const label = (k) => k.replace(/_id$/, "").replaceAll("_", " ");
export function Select({ name, path, ...props }) {
  const [items, set] = useState([]);
  useEffect(() => {
    options(path)
      .then(set)
      .catch((e) => notify(e.message));
  }, [path]);
  return (
    <select required name={name} {...props}>
      <option value="">Select {label(name)}</option>
      {items.map((i) => (
        <option key={i.id} value={i.id}>
          {i.name} · {i.id}
        </option>
      ))}
    </select>
  );
}
export function Form({ fields, submit, title, button = "Save", initial = {} }) {
  const [busy, set] = useState(false);
  return (
    <form
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault();
        let el = e.currentTarget,
          d = Object.fromEntries(new FormData(el));
        for (let k in d)
          if (["number", "signed"].includes(fields[k]) || k.endsWith("_id"))
            d[k] = Number(d[k]);
        set(true);
        try {
          await submit(d);
          notify("Saved successfully");
          el.reset();
        } catch (err) {
          notify(err.message);
        } finally {
          set(false);
        }
      }}
    >
      <h3>{title}</h3>
      <div className="fields">
        {Object.entries(fields).map(([k, t]) => (
          <label key={k}>
            {label(k)}
            {k.endsWith("_id") && t !== "number" ? (
              <Select name={k} path={t} defaultValue={initial[k]} />
            ) : Array.isArray(t) ? (
              <select name={k}>
                {t.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            ) : (
              <input
                required
                name={k}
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
          </label>
        ))}
      </div>
      <button disabled={busy}>{busy ? "Saving…" : button}</button>
    </form>
  );
}
export function Table({ path, cols, actions, rev = 0 }) {
  const [page, set] = useState(1);
  const d = useData(
    path + (path.includes("?") ? "&" : "?") + "page=" + page,
    rev,
  );
  if (!d) return <p>{d === null ? "Unavailable" : "Loading…"}</p>;
  return (
    <section className="panel">
      {d.items.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {cols.map((k) => (
                  <th key={k}>
                    {label(k)}
                    {k.endsWith("_id") ? " ID" : ""}
                  </th>
                ))}
                {actions && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {d.items.map((r, i) => (
                <tr key={i}>
                  {cols.map((k) => (
                    <td key={k}>
                      {k === "days" ? (
                        <ExpiryBadge days={r[k]} />
                      ) : k === "value_paise" ? (
                        money(r[k])
                      ) : (
                        String(r[k] ?? "—")
                      )}
                    </td>
                  ))}
                  {actions && <td>{actions(r)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No records found</p>
      )}
      <footer>
        {d.total} records · Page {page}
        <span>
          <button disabled={page === 1} onClick={() => set(page - 1)}>
            Previous
          </button>{" "}
          <button disabled={page * 15 >= d.total} onClick={() => set(page + 1)}>
            Next
          </button>
        </span>
      </footer>
    </section>
  );
}
