import React from "react";
export default function ExpiryBadge({ days }) {
  return (
    <b
      className={
        "badge " + (days <= 7 ? "red" : days <= 30 ? "orange" : "green")
      }
    >
      {days < 0 ? "Expired" : days + " days"}
    </b>
  );
}
