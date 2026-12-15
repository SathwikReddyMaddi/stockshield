import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Inbox,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  SearchX,
} from "lucide-react";
import { money } from "../../api/inventoryApi";
export const Logo = () => (
  <strong className="logo">
    <i>
      <ShieldCheck size={25} />
    </i>
    <span>StockShield</span>
  </strong>
);
export const Button = ({
  variant = "primary",
  loading,
  disabled,
  children,
  ...props
}) => (
  <button
    {...props}
    className={variant}
    disabled={disabled || loading}
    aria-busy={!!loading}
  >
    {loading ? "Working…" : children}
  </button>
);
export const Input = (props) => <input {...props} />;
export const Select = (props) => <select {...props} />;
export const Textarea = (props) => <textarea {...props} />;
export const Card = ({ className = "", ...props }) => (
  <section className={"panel " + className} {...props} />
);
export const Badge = ({ tone = "brand", ...props }) => (
  <span className={"badge " + tone} {...props} />
);
export const Tooltip = ({ text, children }) => (
  <span className="tip" data-tip={text} title={text}>
    {children}
  </span>
);
export const Skeleton = () => (
  <div role="status" aria-label="Loading" className="skeleton" />
);
export const Toast = ({ message }) =>
  message && (
    <div className="toast" role="alert">
      {message}
    </div>
  );
export const PageHeader = ({ title, subtitle, children }) => (
  <div className="row pageHead">
    <div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {children}
  </div>
);
export function Modal({ title, close, drawer, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={drawer ? "drawer" : ""}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div>
        <div className="row">
          <h2>{title}</h2>
          <button
            type="button"
            className="ghost"
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function ConfirmDialog({ title, close, confirm }) {
  return (
    <Modal title={title} close={close}>
      <p>This will update your workspace immediately.</p>
      <div className="row">
        <Button type="button" variant="secondary" onClick={close}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => {
            close();
            confirm();
          }}
        >
          Confirm
        </Button>
      </div>
    </Modal>
  );
}
export function EmptyState({ title = "No results yet", children, action }) {
  return (
    <div className="empty">
      <i>
        <SearchX size={34} />
      </i>
      <h3>{title}</h3>
      {children}
      {action}
    </div>
  );
}
export const Tabs = ({ items, value, change }) => (
  <div className="cluster">
    {items.map((x) => (
      <button
        type="button"
        key={x}
        aria-pressed={value === x}
        className={value === x ? "selected" : "ghost"}
        onClick={() => change(x)}
      >
        {x}
      </button>
    ))}
  </div>
);
export function Pagination({ page, set, size, resize, total }) {
  return (
    <footer className="row">
      <span>{total} records</span>
      <div className="cluster">
        <Select
          aria-label="Rows per page"
          value={size}
          onChange={(e) => {
            resize(+e.target.value);
            set(1);
          }}
        >
          {[10, 15, 25, 50, 100].map((x) => (
            <option key={x} value={x}>
              {x} / page
            </option>
          ))}
        </Select>
        <Button
          variant="secondary"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => set(page - 1)}
        >
          <ChevronLeft />
        </Button>
        {page}
        <Button
          variant="secondary"
          aria-label="Next page"
          disabled={page * size >= total}
          onClick={() => set(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </footer>
  );
}
export function StatCard({ title, Icon, value, tone, currency, index, hint }) {
  const [n, set] = useState(value);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start = performance.now(),
      frame;
    function tick(t) {
      let p = Math.min(1, Math.max(0, (t - start) / 270));
      set(Math.round(value * p));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <Card
      className={"stat " + tone}
      style={{ animationDelay: index * 35 + "ms" }}
    >
      <i>
        <Icon />
      </i>
      <div>{title}</div>
      <strong>{currency ? money(n) : n}</strong>
      <small>{hint}</small>
    </Card>
  );
}
export function useDebounce(value) {
  const [v, set] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => set(value), 220);
    return () => clearTimeout(id);
  }, [value]);
  return v;
}
