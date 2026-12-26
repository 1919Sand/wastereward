"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

type Segment = { label: string; value: number; color: string };

export default function CustomerDonut({ segments, centerValue, centerLabel }: { segments: Segment[]; centerValue: string; centerLabel: string }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const data = total === 0 ? [{ label: "No data", value: 1, color: "#e4eadf" }] : segments;
  return (
    <div className="donut-wrap">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius={58} outerRadius={82} paddingAngle={total === 0 ? 0 : 2} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((seg) => <Cell key={seg.label} fill={seg.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center"><strong>{centerValue}</strong><span>{centerLabel}</span></div>
      </div>
      <ul className="donut-legend">
        {segments.map((seg) => (
          <li key={seg.label}>
            <i style={{ background: seg.color }} />
            <span>{seg.label}</span>
            <b>{seg.value.toLocaleString("en-IN")}{total > 0 ? ` (${Math.round((seg.value / total) * 100)}%)` : ""}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
