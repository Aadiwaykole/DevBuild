import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { aggregateLanguages, computeActivity, getRepositories } from "@/lib/dashboardData";
import { Card, StatTile, timeAgo } from "@/components/dashboard/ui";
import { LanguageDonut, TrendChart } from "@/components/dashboard/charts/Charts";
import { languageColorMap } from "@/components/dashboard/charts/theme";
import RepositoryAnalysisPanel from "@/components/dashboard/RepositoryAnalysisPanel";

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const current = await getCurrentUser();
  if (!current) redirect("/");

  const [repo, allRepos] = await Promise.all([
    prisma.repository.findFirst({
      where: { id, userId: current.user.id },
      include: {
        languages: true,
        dependencies: { orderBy: { name: "asc" } },
        commits: { orderBy: { committedAt: "desc" } },
      },
    }),
    getRepositories(current.user.id),
  ]);

  if (!repo) notFound();

  const activity = computeActivity(repo.commits.map((c) => c.committedAt));
  const languages = aggregateLanguages([repo]);
  const colors = languageColorMap(aggregateLanguages(allRepos));
  const deps = repo.dependencies.filter((d) => d.type !== "development");
  const devDeps = repo.dependencies.filter((d) => d.type === "development");

  return (
    <div className="space-y-6">
      <Link href="/dashboard/repositories" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft size={15} /> All repositories
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white sm:text-3xl">{repo.name}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">{repo.description || "No description"}</p>
          <p className="mt-2 text-xs text-zinc-500">
            {repo.language ?? "Unknown language"} · branch {repo.defaultBranch ?? "—"} · created{" "}
            {repo.githubCreatedAt?.toLocaleDateString() ?? "—"} · updated {timeAgo(repo.githubUpdatedAt)}
          </p>
        </div>
        {repo.htmlUrl && (
          <a
            href={repo.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-200 hover:bg-white/[0.05]"
          >
            View on GitHub <ExternalLink size={14} />
          </a>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Commits synced" value={repo.commits.length} hint={`${activity.activeDays} active days`} />
        <StatTile label="Stars" value={repo.stars} hint={`${repo.forks} forks`} />
        <StatTile label="Open issues" value={repo.openIssues} />
        <StatTile label="Size" value={`${(repo.size / 1024).toFixed(1)} MB`} hint={`${repo.dependencies.length} dependencies`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Commit trend" description="Commits per month, last 12 months">
          <TrendChart data={activity.months} />
        </Card>
        <Card className="lg:col-span-2" title="Languages">
          {languages.length ? (
            <LanguageDonut data={languages} maxSlices={5} colors={colors} />
          ) : (
            <p className="text-sm text-zinc-500">No language data.</p>
          )}
        </Card>
      </div>

      <Card title="Deep analysis" description="Live scan of the repository file tree on GitHub">
        <RepositoryAnalysisPanel owner={current.user.username} repo={repo.name} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent commits">
          {repo.commits.length === 0 ? (
            <p className="text-sm text-zinc-500">No commits synced.</p>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {repo.commits.slice(0, 10).map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                  <p className="min-w-0 truncate text-sm text-zinc-200">{c.message.split("\n")[0]}</p>
                  <span className="shrink-0 text-xs text-zinc-500">{timeAgo(c.committedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Dependencies" description={`${deps.length} runtime · ${devDeps.length} dev`}>
          {repo.dependencies.length === 0 ? (
            <p className="text-sm text-zinc-500">No package.json found.</p>
          ) : (
            <div className="space-y-4">
              {[
                ["Runtime", deps],
                ["Development", devDeps],
              ].map(([label, list]) =>
                (list as typeof deps).length ? (
                  <div key={label as string}>
                    <p className="text-xs text-zinc-500">{label as string}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(list as typeof deps).map((d) => (
                        <span key={d.id} className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                          {d.name} <span className="text-zinc-500">{d.version}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
