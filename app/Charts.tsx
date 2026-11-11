"use client";

import { Cell, Legend, Pie, PieChart, Tooltip } from "recharts";

export type Slice = { name: string; value: number };

// Recharts draws every slice in the same grey unless given colors, which makes
// a pie chart unreadable; these are its documentation's example colors.
const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d", "#ffc658", "#a4de6c"];

function label(total: number) {
  return ({ name, value }: { name?: string; value?: number }) =>
    `${name}: ${value} (${(((value ?? 0) / total) * 100).toFixed(1)}%)`;
}

export function PieByCount({ title, data }: { title: string; data: Slice[] }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <section>
      <h2>{title}</h2>
      {total === 0 ? (
        <p>No books yet.</p>
      ) : (
        <PieChart width={640} height={360}>
          <Pie data={data} dataKey="value" nameKey="name" label={label(total)} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={d.name} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => `${v} (${((Number(v) / total) * 100).toFixed(1)}%)`} />
          <Legend />
        </PieChart>
      )}
    </section>
  );
}
