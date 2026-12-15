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
const colors = ["#e46258", "#f7aa44", "#e4cf74", "#159a86"];
export default function StockChart({ history, distribution }) {
  return (
    <div className="charts">
      <section className="panel">
        <h3>Expiry loss · on hand</h3>
        <ResponsiveContainer width="100%" height={225}>
          <BarChart data={history}>
            <CartesianGrid vertical={false} stroke="#e9eeee" />
            <XAxis dataKey="name" tickFormatter={(x) => x.slice(5)} />
            <YAxis width={80} tickFormatter={money} />
            <Tooltip formatter={money} />
            <Bar dataKey="value" fill="#128878" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </section>
      <section className="panel">
        <h3>Batches by expiry</h3>
        <ResponsiveContainer width="100%" height={175}>
          <PieChart>
            <Pie
              data={distribution}
              dataKey="value"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={3}
            >
              {distribution.map((x, i) => (
                <Cell key={i} fill={colors[i]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="legend">
          {distribution.map((x, i) => (
            <span key={i}>
              <b style={{ color: colors[i] }}>● </b>
              {x.name} · {x.value}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
