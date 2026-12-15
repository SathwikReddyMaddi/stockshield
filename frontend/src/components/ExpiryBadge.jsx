import React from "react";
import { AlertCircle, Clock3, CheckCircle2 } from "lucide-react";
import { Badge } from "./ui/index.jsx";
export default function ExpiryBadge({ days }) {
  const Icon = days <= 7 ? AlertCircle : days <= 30 ? Clock3 : CheckCircle2;
  return (
    <Badge tone={days <= 7 ? "danger" : days <= 30 ? "warn" : "safe"}>
      <Icon size={15} />
      {days < 0
        ? "Expired"
        : days === 0
          ? "Due today"
          : days > 30
            ? "Safe"
            : days + " day" + (days === 1 ? "" : "s") + " left"}
    </Badge>
  );
}
