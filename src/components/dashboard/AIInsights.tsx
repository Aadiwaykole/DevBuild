"use client";

import { useState } from "react";
import { Compass, GraduationCap, Sparkles, Target } from "lucide-react";

export interface Insight {
  id: string;
  developmentFocus: string;
  strongestSkill: string;
  nextLearningArea: string;
  summary: string;
  recommendations: unknown;
  createdAt: string;
}

function recs(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

export default function AIInsights({ initial }: { initial: Insight[] }) {
  const [history, setHistory] = useState<Insight[]>(initial);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const insight = history[selected];

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/github/insights", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to generate insights");
      setHistory((h) => [data.insights, ...h]);
      setSelected(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#338ced]/15 via-[#191919] to-[#9887ef]/10 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-white">
            <Sparkles size={16} className="text-[#9887ef]" /> AI career analysis
          </p>
          <p className="mt-1 max-w-lg text-sm text-zinc-400">
            Uses your synced repositories, languages, detected skills and commit history to describe where you are and what to learn next.
          </p>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black hover:bg-zinc-200 disabled:opacity-60"
        >
          {loading ? "Analyzing…" : history.length ? "Generate new analysis" : "Generate insights"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#dc3c3d]/40 bg-[#dc3c3d]/10 p-4 text-sm text-[#eb6263]">{error}</div>
      )}

      {loading && !insight && (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      )}

      {!insight && !loading && (
        <p className="text-center text-sm text-zinc-500">No analysis yet. Generate one to get started.</p>
      )}

      {insight && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { label: "Development focus", value: insight.developmentFocus, icon: Compass, color: "#338ced" },
              { label: "Strongest skill", value: insight.strongestSkill, icon: Target, color: "#00a888" },
              { label: "Next learning area", value: insight.nextLearningArea, icon: GraduationCap, color: "#9887ef" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${color}22` }}>
                  <Icon size={16} style={{ color }} />
                </div>
                <p className="mt-3 text-xs text-zinc-500">{label}</p>
                <p className="mt-1 text-sm font-medium leading-6 text-white">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <section className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5 lg:col-span-3">
              <h2 className="text-sm font-semibold text-white">Your growth summary</h2>
              <p className="mt-3 text-sm leading-7 text-zinc-300">{insight.summary}</p>
            </section>
            <section className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5 lg:col-span-2">
              <h2 className="text-sm font-semibold text-white">Recommendations</h2>
              <ol className="mt-3 space-y-3">
                {recs(insight.recommendations).map((r, i) => (
                  <li key={i} className="flex gap-3 text-sm text-zinc-300">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs text-white">
                      {i + 1}
                    </span>
                    <span className="leading-6">{r}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}

      {history.length > 1 && (
        <section className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5">
          <h2 className="text-sm font-semibold text-white">Previous analyses</h2>
          <p className="mt-0.5 text-xs text-zinc-500">See how the picture of you changed over time</p>
          <ul className="mt-3 divide-y divide-white/[0.05]">
            {history.map((h, i) => (
              <li key={h.id}>
                <button
                  onClick={() => setSelected(i)}
                  className={`flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm ${
                    i === selected ? "text-white" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <span className="truncate">{h.developmentFocus}</span>
                  <span className="shrink-0 text-xs text-zinc-500">
                    {new Date(h.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
