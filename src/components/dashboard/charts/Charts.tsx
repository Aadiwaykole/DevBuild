"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { INK, OTHER, SERIES, axisTick } from "./theme";

/* ------------------------------------------------------------------ */
/* Tooltip                                                             */
/* ------------------------------------------------------------------ */

interface TooltipPayload {
  value?: number | string;
  payload?: Record<string, unknown>;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  unit = "commits",
  labelKey,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
  unit?: string;
  labelKey?: string;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const title = labelKey ? String(item.payload?.[labelKey] ?? "") : label;

  return (
    <div className="rounded-lg border border-white/10 bg-[#0b0b0b]/95 px-3 py-2 shadow-xl backdrop-blur">
      <p className="text-xs text-zinc-400">{title}</p>
      <p className="mt-0.5 text-sm font-semibold text-white">
        {Number(item.value).toLocaleString()}{" "}
        <span className="font-normal text-zinc-400">{unit}</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Trend (area) chart                                                  */
/* ------------------------------------------------------------------ */

export function TrendChart({
  data,
  height = 260,
  color = SERIES[0],
}: {
  data: { label: string; commits: number }[];
  height?: number;
  color?: string;
}) {
  const id = `fill-${color.replace("#", "")}`;

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={INK.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={axisTick}
            axisLine={{ stroke: INK.axis }}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: INK.axis, strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="commits"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${id})`}
            activeDot={{ r: 5, stroke: INK.surface, strokeWidth: 2, fill: color }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Simple vertical bar chart                                           */
/* ------------------------------------------------------------------ */

export function SimpleBarChart({
  data,
  xKey,
  height = 220,
  color = SERIES[0],
  tooltipLabel,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  height?: number;
  color?: string;
  tooltipLabel?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid stroke={INK.grid} vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={axisTick}
            axisLine={{ stroke: INK.axis }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
          <Tooltip
            content={<ChartTooltip labelKey={tooltipLabel} />}
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
          />
          <Bar dataKey="commits" fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Language donut with legend                                          */
/* ------------------------------------------------------------------ */

export function LanguageDonut({
  data,
  maxSlices = 7,
  colors,
}: {
  data: { language: string; bytes: number; percent: number }[];
  maxSlices?: number;
  /** Fixed language -> color map so a language keeps its color across pages. */
  colors?: Record<string, string>;
}) {
  const top = data.slice(0, maxSlices);
  const rest = data.slice(maxSlices);
  const slices = top.map((d, i) => ({
    ...d,
    color: colors ? (colors[d.language] ?? OTHER) : SERIES[i],
  }));

  if (rest.length) {
    slices.push({
      language: "Other",
      bytes: rest.reduce((a, b) => a + b.bytes, 0),
      percent: rest.reduce((a, b) => a + b.percent, 0),
      color: OTHER,
    });
  }

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="bytes"
              nameKey="language"
              innerRadius="62%"
              outerRadius="100%"
              stroke={INK.surface}
              strokeWidth={2}
              paddingAngle={0}
              isAnimationActive={false}
            >
              {slices.map((s) => (
                <Cell key={s.language} fill={s.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as (typeof slices)[number];
                return (
                  <div className="rounded-lg border border-white/10 bg-[#0b0b0b]/95 px-3 py-2 shadow-xl">
                    <p className="text-xs text-zinc-400">{p.language}</p>
                    <p className="text-sm font-semibold text-white">
                      {p.percent.toFixed(1)}%
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-white">{data.length}</span>
          <span className="text-xs text-zinc-500">languages</span>
        </div>
      </div>

      <ul className="w-full space-y-2">
        {slices.map((s) => (
          <li key={s.language} className="flex items-center gap-3 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className="flex-1 truncate text-zinc-300">{s.language}</span>
            <span className="tabular-nums text-zinc-400">{s.percent.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
