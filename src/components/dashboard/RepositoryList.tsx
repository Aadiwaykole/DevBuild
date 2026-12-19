"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GitCommitHorizontal, GitFork, Search, Star } from "lucide-react";

export interface RepoListItem {
  id: string;
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  commits: number;
  updatedAt: string | null;
}

const SORTS = {
  updated: "Recently updated",
  commits: "Most commits",
  stars: "Most stars",
  name: "Name",
} as const;

function ago(date: string | null) {
  if (!date) return "";
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days < 1) return "today";
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export default function RepositoryList({
  repos,
  languageColors,
}: {
  repos: RepoListItem[];
  languageColors: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("all");
  const [sort, setSort] = useState<keyof typeof SORTS>("updated");

  const languages = useMemo(
    () => Array.from(new Set(repos.map((r) => r.language).filter(Boolean))) as string[],
    [repos]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repos
      .filter((r) => language === "all" || r.language === language)
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sort === "commits") return b.commits - a.commits;
        if (sort === "stars") return b.stars - a.stars;
        if (sort === "name") return a.name.localeCompare(b.name);
        return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
      });
  }, [repos, query, language, sort]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search repositories…"
            className="w-full rounded-lg border border-white/10 bg-[#191919] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
          />
        </label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#191919] px-3 py-2 text-sm text-zinc-200 focus:outline-none"
        >
          <option value="all">All languages</option>
          {languages.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}
          className="rounded-lg border border-white/10 bg-[#191919] px-3 py-2 text-sm text-zinc-200 focus:outline-none"
        >
          {Object.entries(SORTS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-4 text-xs text-zinc-500">
        {filtered.length} of {repos.length} repositories
      </p>

      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {filtered.map((repo) => (
          <Link
            key={repo.id}
            href={`/dashboard/repositories/${repo.id}`}
            className="group flex flex-col rounded-2xl border border-white/[0.07] bg-[#191919] p-5 transition hover:border-white/20"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="truncate font-medium text-white group-hover:underline">{repo.name}</h3>
              <span className="shrink-0 text-xs text-zinc-500">{ago(repo.updatedAt)}</span>
            </div>
            <p className="mt-1.5 line-clamp-2 min-h-10 text-sm text-zinc-400">
              {repo.description || "No description"}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              {repo.language && (
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: languageColors[repo.language] ?? "#5c5c5c" }}
                  />
                  {repo.language}
                </span>
              )}
              <span className="flex items-center gap-1">
                <GitCommitHorizontal size={13} /> {repo.commits}
              </span>
              <span className="flex items-center gap-1">
                <Star size={13} /> {repo.stars}
              </span>
              <span className="flex items-center gap-1">
                <GitFork size={13} /> {repo.forks}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 text-center text-sm text-zinc-500">No repositories match your filters.</p>
      )}
    </div>
  );
}
