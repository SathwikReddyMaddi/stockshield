import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { money } from "../api/inventoryApi";
import { Card } from "./ui/index.jsx";
const colors = ["#ec5278", "#f49845", "#9271ed", "#16b993"];
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
function Tip({ active, payload, currency }) {
  const x = payload?.[0];
  return active && x ? (
    <div className="chartTip">
      {x.payload.name} · <b>{currency ? money(x.value) : x.value}</b>
    </div>
  ) : null;
}
export default React.memo(function StockChart({ history, distribution }) {
  return (
    <div className="charts">
      <Card>
        <h3>Monthly expiry loss</h3>
        <p>Expired stock still on hand · INR</p>
        <ResponsiveContainer
          width="100%"
          height={212}
          minWidth={1}
          initialDimension={{ width: 320, height: 212 }}
        >
          <BarChart data={history}>
            <defs>
              <linearGradient id="violet" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#6650eb" />
                <stop offset="1" stopColor="#b9a7ff" />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="var(--line)"
            />
            <XAxis
              axisLine={false}
              tickLine={false}
              dataKey="name"
              tickFormatter={(x) =>
                new Date(x + "-01T12:00").toLocaleString("en", {
                  month: "short",
                })
              }
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={80}
              tickFormatter={(x) => money(x).replace(/\.00$/, "")}
            />
            <Tooltip
              cursor={{ fill: "var(--tint)" }}
              content={<Tip currency />}
            />
            <Bar
              isAnimationActive={motion}
              animationDuration={280}
              dataKey="value"
              fill="url(#violet)"
              maxBarSize={48}
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card>
        <h3>Expiry distribution</h3>
        <p>On-hand batches by remaining shelf life</p>
        <div className="donut">
          <ResponsiveContainer
            width="100%"
            height={205}
            minWidth={1}
            initialDimension={{ width: 180, height: 205 }}
          >
            <PieChart>
              <Pie
                isAnimationActive={motion}
                animationDuration={280}
                data={distribution}
                dataKey="value"
                innerRadius="68%"
                outerRadius="96%"
                cornerRadius={5}
                stroke="none"
                paddingAngle={3}
              >
                {distribution.map((x, i) => (
                  <Cell key={i} fill={colors[i]} />
                ))}
              </Pie>
              <Tooltip content={<Tip />} />
            </PieChart>
          </ResponsiveContainer>
          <div>
            {distribution.map((x, i) => (
              <div className="row key" key={i}>
                <span>
                  <b style={{ color: colors[i] }}>● </b>
                  {x.name}
                </span>
                <b>{x.value}</b>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
});
