"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { date: string; views: number; redemptions: number };

function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function TrafficTrendChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gViews" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16a34a" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#16a34a" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gRedemptions" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0b43a" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#f0b43a" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#edf1ea" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} tick={{ fontSize: 11, fill: "#7c897f" }} tickLine={false} axisLine={{ stroke: "#e3eadf" }} minTickGap={28} />
        <YAxis tick={{ fontSize: 11, fill: "#7c897f" }} tickLine={false} axisLine={false} width={44} allowDecimals={false} />
        <Tooltip
          labelFormatter={(l) => fmtDate(String(l))}
          contentStyle={{ borderRadius: 12, border: "1px solid #e3eadf", fontSize: 12, boxShadow: "0 12px 30px rgba(20,50,30,.12)" }}
          formatter={(value, name) => [value as number, name === "views" ? "Views" : "Redemptions"]}
        />
        <Area type="monotone" dataKey="views" stroke="#16a34a" strokeWidth={2.5} fill="url(#gViews)" dot={false} activeDot={{ r: 4 }} />
        <Area type="monotone" dataKey="redemptions" stroke="#e5a21f" strokeWidth={2.5} fill="url(#gRedemptions)" dot={false} activeDot={{ r: 4 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
