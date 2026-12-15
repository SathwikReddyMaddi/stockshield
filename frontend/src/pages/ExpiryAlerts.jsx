import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Table, useRows } from "../components/UI";
import { Badge, Card, Skeleton, EmptyState } from "../components/ui/index.jsx";
import ExpiryBadge from "../components/ExpiryBadge";
export default function ExpiryAlerts() {
  const data = useRows("/alerts/expiry");
  if (!data)
    return data === null ? (
      <EmptyState title="Alerts unavailable" />
    ) : (
      <Skeleton />
    );
  return (
    <>
      <div className="columns">
        {["Expired", "Within 7 days", "8–30 days", "Later"].map((title, i) => {
          const rows = data.filter(
            (x) =>
              (x.days < 0 ? 0 : x.days <= 7 ? 1 : x.days <= 30 ? 2 : 3) === i,
          );
          return (
            (i < 3 || rows.length > 0) && (
              <Card key={title}>
                <div className="row">
                  <h3>{title}</h3>
                  <Badge tone={i < 2 ? "danger" : "warn"}>{rows.length}</Badge>
                </div>
                <div className="timeline">
                  {rows.map((x) => (
                    <Link
                      className="line row"
                      key={x.batch_id}
                      to={"/batches?q=" + encodeURIComponent(x.batch_number)}
                    >
                      <div>
                        <b>{x.name}</b>
                        <small>
                          {x.batch_number} · {x.expiry_date}
                        </small>
                      </div>
                      <ExpiryBadge days={x.days} />
                      <ArrowUpRight />
                    </Link>
                  ))}
                  {!rows.length && <p>No alerts in this window.</p>}
                </div>
              </Card>
            )
          );
        })}
      </div>
      <h3>Low stock</h3>
      <Table
        path="/alerts/low-stock"
        cols={["name", "quantity", "reorder_level"]}
      />
    </>
  );
}
