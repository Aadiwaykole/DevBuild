"use client";

import { useMemo, useState } from "react";
import { HEAT } from "./theme";

function key(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function level(count: number, max: number) {
  if (count === 0) return 0;
  if (max <= 4) return Math.min(count, 4);
  const ratio = count / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

const CELL = 11;
const GAP = 3;

export default function ContributionHeatmap({
  daily,
}: {
  daily: Record<string, number>;
}) {
  const [hover, setHover] = useState<{ date: string; count: number; x: number; y: number } | null>(null);

  const { weeks, months, max, total } = useMemo(() => {
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setDate(start.getDate() - 364);
    start.setDate(start.getDate() - start.getDay()); // align to Sunday

    const weeks: { date: Date; count: number }[][] = [];
    const months: { label: string; col: number }[] = [];
    let max = 0;
    let total = 0;
    const cursor = new Date(start);
    let lastMonth = -1;

    while (cursor <= end) {
      const week: { date: Date; count: number }[] = [];
      for (let i = 0; i < 7; i++) {
        if (cursor <= end) {
          const count = daily[key(cursor)] || 0;
          max = Math.max(max, count);
          total += count;
          week.push({ date: new Date(cursor), count });
          if (cursor.getDate() <= 7 && cursor.getMonth() !== lastMonth && i === 0) {
            months.push({
              label: cursor.toLocaleString("en-US", { month: "short" }),
              col: weeks.length,
            });
            lastMonth = cursor.getMonth();
          }
        }
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }
    return { weeks, months, max, total };
  }, [daily]);

  const width = weeks.length * (CELL + GAP) + 28;
  const height = 7 * (CELL + GAP) + 20;

  return (
    <div>
      <div className="relative overflow-x-auto pb-1">
        <svg width={width} height={height} role="img" aria-label={`${total} commits in the last year`}>
          {months.map((m) => (
            <text key={`${m.label}-${m.col}`} x={28 + m.col * (CELL + GAP)} y={10} fontSize={10} fill="#9c9c9c">
              {m.label}
            </text>
          ))}
          {["Mon", "Wed", "Fri"].map((d, i) => (
            <text key={d} x={0} y={20 + (1 + i * 2) * (CELL + GAP) + 9} fontSize={10} fill="#9c9c9c">
              {d}
            </text>
          ))}
          {weeks.map((week, w) =>
            week.map((day) => {
              const x = 28 + w * (CELL + GAP);
              const y = 20 + day.date.getDay() * (CELL + GAP);
              return (
                <rect
                  key={key(day.date)}
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx={2.5}
                  fill={HEAT[level(day.count, max)]}
                  onMouseEnter={() => setHover({ date: key(day.date), count: day.count, x, y })}
                  onMouseLeave={() => setHover(null)}
                >
                  <title>{`${day.count} commits on ${day.date.toDateString()}`}</title>
                </rect>
              );
            })
          )}
        </svg>
        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-white/10 bg-[#0b0b0b] px-2.5 py-1.5 text-xs shadow-xl"
            style={{ left: hover.x + CELL / 2, top: hover.y - 4 }}
          >
            <span className="font-semibold text-white">{hover.count} commits</span>{" "}
            <span className="text-zinc-400">
              on {new Date(`${hover.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
        <span>{total.toLocaleString()} commits in the last year</span>
        <span className="flex items-center gap-1.5">
          Less
          {HEAT.map((c) => (
            <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
