import { redirect } from "next/navigation";
import { CalendarDays, Clock, Flame, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/currentUser";
import { computeActivity, getCommits } from "@/lib/dashboardData";
import { Card, EmptyState, PageHeader, StatTile } from "@/components/dashboard/ui";
import { SimpleBarChart, TrendChart } from "@/components/dashboard/charts/Charts";
import ContributionHeatmap from "@/components/dashboard/charts/ContributionHeatmap";

function formatHour(h: number) {
  const suffix = h < 12 ? "am" : "pm";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${suffix}`;
}

export default async function ActivityPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/");

  const commits = await getCommits(current.user.id);

  if (commits.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="Activity" title="Your coding activity" />
        <EmptyState title="No commits synced yet" description="Sync your GitHub data to see your activity patterns." />
      </div>
    );
  }

  const activity = computeActivity(commits.map((c) => c.committedAt));
  const hourly = activity.hourly.map((h) => ({ ...h, label: formatHour(h.hour) }));

  const peakMonth = [...activity.allMonths].sort((a, b) => b.commits - a.commits)[0];

  // Simple yearly milestones for the timeline
  const years: Record<string, { commits: number; months: number }> = {};
  for (const m of activity.allMonths) {
    const year = m.key.slice(0, 4);
    years[year] ??= { commits: 0, months: 0 };
    years[year].commits += m.commits;
    if (m.commits > 0) years[year].months++;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Activity"
        title="Your coding activity"
        description="When and how consistently you ship code."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Current streak" value={`${activity.currentStreak}d`} icon={Flame} hint="Consecutive days with commits" />
        <StatTile label="Longest streak" value={`${activity.longestStreak}d`} icon={Trophy} hint={`${activity.activeDays} active days total`} />
        <StatTile
          label="Most productive day"
          value={activity.busiestWeekday ?? "—"}
          icon={CalendarDays}
          hint={
            activity.busiestDay
              ? `Record: ${activity.busiestDay.commits} commits on ${new Date(`${activity.busiestDay.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
              : undefined
          }
        />
        <StatTile
          label="Peak hour"
          value={activity.busiestHour !== null ? formatHour(activity.busiestHour) : "—"}
          icon={Clock}
          hint="Hour with the most commits"
        />
      </div>

      <Card title="Contributions" description="Daily commits over the last year">
        <ContributionHeatmap daily={activity.daily} />
      </Card>

      <Card
        title="Full history"
        description={`Commits per month since your first synced commit${peakMonth ? ` · peak: ${peakMonth.label} (${peakMonth.commits})` : ""}`}
      >
        <TrendChart data={activity.allMonths} height={280} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="By day of week" description="Total commits per weekday">
          <SimpleBarChart data={activity.weekday} xKey="label" />
        </Card>
        <Card title="By hour of day" description="Your local time">
          <SimpleBarChart data={hourly} xKey="label" tooltipLabel="label" />
        </Card>
      </div>

      <Card title="Year by year" description="How your output has changed">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(years)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([year, v]) => (
              <div key={year} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <p className="text-xs text-zinc-500">{year}</p>
                <p className="mt-1 text-2xl font-semibold text-white">{v.commits.toLocaleString()}</p>
                <p className="text-xs text-zinc-500">
                  commits · {v.months} active month{v.months === 1 ? "" : "s"}
                </p>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}
