import React from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  AlarmClock,
  CalendarDays,
  PackageMinus,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../hooks/useData";
import StockChart from "../components/StockChart";
import {
  Card,
  StatCard,
  PageHeader,
  Skeleton,
  EmptyState,
} from "../components/ui/index.jsx";
import ExpiryBadge from "../components/ExpiryBadge";
export default function Dashboard() {
  const d = useData("/analytics/overview"),
    alerts = useData("/alerts/expiry?size=5"),
    user = useAuth();
  if (!d)
    return d === null ? (
      <EmptyState title="Overview unavailable" />
    ) : (
      <Skeleton />
    );
  return (
    <>
      <PageHeader
        title={"Hello, " + user.name}
        subtitle={new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}
      >
        <div className="cluster">
          {user.role !== "staff" && (
            <Link className="secondary" to="/stock-in">
              <ArrowDownLeft />
              Stock in
            </Link>
          )}
          <Link className="primary" to="/stock-out">
            <ArrowUpRight />
            Stock out
          </Link>
        </div>
      </PageHeader>
      <div className="stats">
        {[
          ["Stock value", Wallet, d.value, "brand", "All locations"],
          ["Due in 7 days", AlarmClock, d.week, "danger", "Critical batches"],
          [
            "Due in 30 days",
            CalendarDays,
            d.month,
            "warn",
            "Includes this week",
          ],
          ["Low stock", PackageMinus, d.low, "blue", "At reorder level"],
          ["Expired loss", TrendingDown, d.loss, "danger", "This month"],
        ].map(([title, Icon, value, tone, hint], i) => (
          <StatCard
            key={title}
            {...{ title, Icon, value, tone, hint }}
            index={i}
            currency={i === 0 || i === 4}
          />
        ))}
      </div>
      <StockChart {...d} />
      <Card>
        <div className="row">
          <h3>Needs attention</h3>
          <Link to="/expiry-alerts">
            View all alerts <ArrowRight />
          </Link>
        </div>
        {!alerts ? (
          <Skeleton />
        ) : alerts.items.length ? (
          alerts.items.map((x) => (
            <div className="row line" key={x.batch_id}>
              <b>{x.name}</b>
              <span>{x.batch_number}</span>
              <span>{x.expiry_date}</span>
              <ExpiryBadge days={x.days} />
              <Link to={"/batches?q=" + encodeURIComponent(x.batch_number)}>
                Review <ArrowUpRight />
              </Link>
            </div>
          ))
        ) : (
          <EmptyState title="All caught up" />
        )}
      </Card>
    </>
  );
}
