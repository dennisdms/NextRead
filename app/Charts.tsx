"use client";

import { useId } from "react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";

export type Slice = { name: string; value: number; fill?: string; striped?: boolean };

const FALLBACK_FILL = "#8A8F98";
const PAPER = "#EEF1EA";

const percent = (value: number, total: number) => `${((value / total) * 100).toFixed(1)}%`;

export function PieByCount({ title, data }: { title: string; data: Slice[] }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const patternId = `hatch-${useId().replace(/\W/g, "")}`;

  return (
    <section className="chart">
      <h2>{title}</h2>
      {total === 0 ? (
        <p className="empty">No books yet.</p>
      ) : (
        <div className="chart-body">
          <PieChart width={168} height={168} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <defs>
              {data.map(
                (d, i) =>
                  d.striped && (
                    <pattern
                      key={d.name}
                      id={`${patternId}-${i}`}
                      width={6}
                      height={6}
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width={6} height={6} fill={d.fill ?? FALLBACK_FILL} />
                      <rect width={2} height={6} fill={PAPER} opacity={0.5} />
                    </pattern>
                  ),
              )}
            </defs>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              outerRadius={82}
              startAngle={90}
              endAngle={-270}
              stroke={PAPER}
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={d.striped ? `url(#${patternId}-${i})` : (d.fill ?? FALLBACK_FILL)} />
              ))}
            </Pie>
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const item = active ? payload?.[0] : undefined;
                if (!item) return null;
                const value = Number(item.value);
                return (
                  <div className="chart-tooltip">
                    <strong>{item.name}</strong>
                    {value} book{value === 1 ? "" : "s"}, {percent(value, total)}
                  </div>
                );
              }}
            />
          </PieChart>
          <ul className="legend">
            {data.map((d) => (
              <li key={d.name}>
                <span
                  className={d.striped ? "swatch striped" : "swatch"}
                  style={{ backgroundColor: d.fill ?? FALLBACK_FILL }}
                />
                <span className="legend-name">{d.name}</span>
                <span className="legend-count">{d.value}</span>
                <span className="legend-percent">{percent(d.value, total)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
