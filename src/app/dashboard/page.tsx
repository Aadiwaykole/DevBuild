import Link from "next/link";
import { redirect } from "next/navigation";
import { Flame, FolderGit2, GitCommitHorizontal, Star } from "lucide-react";
import { getCurrentUser } from "@/lib/currentUser";
import {
  aggregateLanguages,
  computeActivity,
  getCommits,
  getRepositories,
} from "@/lib/dashboardData";
import { Card, EmptyState, PageHeader, StatTile, timeAgo } from "@/components/dashboard/ui";
import { LanguageDonut, TrendChart } from "@/components/dashboard/charts/Charts";
import ContributionHeatmap from "@/components/dashboard/charts/ContributionHeatmap";

export default async function OverviewPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/");
  const { session, user } = current;

  const [repositories, commits] = await Promise.all([
    getRepositories(user.id),
    getCommits(user.id),
  ]);

  const firstName = session.user?.name?.split(" ")[0] ?? user.username;

  if (repositories.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="Overview" title={`Welcome, ${firstName}`} />
        <EmptyState
          title="No data yet"
          description="Click “Sync GitHub” at the top to import your repositories, commits and languages. Make sure the sync worker is running."
        />
      </div>
    );
  }

  const activity = computeActivity(commits.map((c) => c.committedAt));
  const languages = aggregateLanguages(repositories);
  const stars = repositories.reduce((a, r) => a + r.stars, 0);
  const change = activity.prev30
    ? Math.round(((activity.last30 - activity.prev30) / activity.prev30) * 100)
    : activity.last30 > 0 ? 100 : 0;

  const topRepos = [...repositories]
    .sort((a, b) => b._count.commits - a._count.commits)
    .slice(0, 5);
  const maxRepoCommits = topRepos[0]?._count.commits || 1;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description="A snapshot of your development journey."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Commits (30 days)"
          value={activity.last30}
          icon={GitCommitHorizontal}
          trend={{ value: change, label: `${change >= 0 ? "+" : ""}${change}% vs previous 30 days` }}
        />
        <StatTile
          label="Current streak"
          value={`${activity.currentStreak}d`}
          icon={Flame}
          hint={`Longest: ${activity.longestStreak} days`}
        />
        <StatTile
          label="Repositories"
          value={repositories.length}
          icon={FolderGit2}
          hint={`${languages.length} languages used`}
        />
        <StatTile label="Stars earned" value={stars} icon={Star} hint={`${activity.total} commits synced`} />
      </div>

      <Card title="Contributions" description="Daily commits over the last year">
        <ContributionHeatmap daily={activity.daily} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card
          className="lg:col-span-3"
          title="Commit trend"
          description="Commits per month, last 12 months"
          action={
            <Link href="/dashboard/activity" className="text-xs text-zinc-400 hover:text-white">
              Details →
            </Link>
          }
        >
          <TrendChart data={activity.months} />
        </Card>
        <Card
          className="lg:col-span-2"
          title="Languages"
          description="Share of code by bytes"
          action={
            <Link href="/dashboard/stack" className="text-xs text-zinc-400 hover:text-white">
              Details →
            </Link>
          }
        >
          {languages.length ? (
            <LanguageDonut data={languages} maxSlices={5} />
          ) : (
            <p className="text-sm text-zinc-500">No language data synced yet.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Most active repositories" description="By synced commits">
          <ul className="space-y-3">
            {topRepos.map((repo) => (
              <li key={repo.id}>
                <Link href={`/dashboard/repositories/${repo.id}`} className="group block">
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate text-zinc-200 group-hover:text-white">{repo.name}</span>
                    <span className="tabular-nums text-zinc-500">{repo._count.commits}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-white/[0.05]">
                    <div
                      className="h-1.5 rounded-full bg-[#338ced]"
                      style={{ width: `${(repo._count.commits / maxRepoCommits) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Recent commits">
          <ul className="divide-y divide-white/[0.05]">
            {commits.slice(0, 7).map((commit) => (
              <li key={commit.id} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm text-zinc-200">{commit.message.split("\n")[0]}</p>
                  <p className="mt-0.5 text-xs text-zinc-500">{commit.repository.name}</p>
                </div>
                <span className="shrink-0 text-xs text-zinc-500">{timeAgo(commit.committedAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
