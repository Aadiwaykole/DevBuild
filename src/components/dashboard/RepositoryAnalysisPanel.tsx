"use client";

import { useState } from "react";
import { ScanSearch } from "lucide-react";
import RepositoryHealth from "./RepositoryHealth";

interface RepositoryAnalysis {
  repository: { defaultBranch: string };
  analysis: {
    technologies: string[];
    architecture: { projectType: string; architecture: string; database: string[] };
    metrics: { totalFiles: number; totalFolders: number; fileTypes: Record<string, number> };
    health: { score: number; issues: string[]; warnings: string[]; suggestions: string[] };
  };
  files: { path: string; type: string }[];
}

export default function RepositoryAnalysisPanel({ owner, repo }: { owner: string; repo: string }) {
  const [data, setData] = useState<RepositoryAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showFiles, setShowFiles] = useState(false);

  async function analyze() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/github/repository?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`
      );
      if (!response.ok) throw new Error("Failed to analyze repository");
      setData(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-6 py-10 text-center">
        <ScanSearch size={22} className="text-zinc-500" />
        <p className="mt-3 text-sm text-zinc-300">Scan the file tree for architecture, metrics and a health score.</p>
        <button
          onClick={analyze}
          disabled={loading}
          className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black hover:bg-zinc-200 disabled:opacity-60"
        >
          {loading ? "Analyzing…" : "Run deep analysis"}
        </button>
        {error && <p className="mt-3 text-sm text-[#eb6263]">{error}</p>}
      </div>
    );
  }

  const { analysis } = data;
  const fileTypes = Object.entries(analysis.metrics.fileTypes).sort((a, b) => b[1] - a[1]);
  const maxType = fileTypes[0]?.[1] || 1;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Project type", analysis.architecture.projectType],
          ["Architecture", analysis.architecture.architecture],
          ["Files", analysis.metrics.totalFiles],
          ["Folders", analysis.metrics.totalFolders],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <p className="text-xs text-zinc-500">{label}</p>
            <p className="mt-1 text-sm font-medium text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-zinc-400">Health</p>
          <div className="mt-3">
            <RepositoryHealth health={analysis.health} />
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-zinc-400">File types</p>
          <ul className="mt-3 space-y-2">
            {fileTypes.slice(0, 8).map(([type, count]) => (
              <li key={type} className="flex items-center gap-3 text-sm">
                <span className="w-16 truncate font-mono text-xs text-zinc-300">{type}</span>
                <div className="h-1.5 flex-1 rounded-full bg-white/[0.05]">
                  <div className="h-1.5 rounded-full bg-[#338ced]" style={{ width: `${(count / maxType) * 100}%` }} />
                </div>
                <span className="w-8 text-right tabular-nums text-xs text-zinc-500">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {(analysis.technologies.length > 0 || analysis.architecture.database.length > 0) && (
        <div>
          <p className="text-xs font-medium text-zinc-400">Detected technologies</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...analysis.technologies, ...analysis.architecture.database].map((t) => (
              <span key={t} className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-zinc-300">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      <div>
        <button onClick={() => setShowFiles(!showFiles)} className="text-xs text-zinc-400 hover:text-white">
          {showFiles ? "Hide" : "Show"} file tree ({data.files.length})
        </button>
        {showFiles && (
          <div className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/[0.06]">
            {data.files.map((file) => (
              <div key={file.path} className="flex justify-between border-b border-white/[0.04] px-3 py-1.5 font-mono text-xs last:border-0">
                <span className="truncate text-zinc-300">{file.path}</span>
                <span className="text-zinc-600">{file.type}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
