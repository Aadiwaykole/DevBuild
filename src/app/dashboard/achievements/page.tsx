import { redirect } from "next/navigation";
import { Lock, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/currentUser";
import {
  aggregateLanguages,
  computeAchievements,
  computeActivity,
  detectSkills,
  getCommits,
  getDependencies,
  getRepositories,
} from "@/lib/dashboardData";
import { PageHeader } from "@/components/dashboard/ui";

export default async function AchievementsPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/");
  const userId = current.user.id;

  const [repositories, commits, dependencies] = await Promise.all([
    getRepositories(userId),
    getCommits(userId),
    getDependencies(userId),
  ]);

  const achievements = computeAchievements({
    activity: computeActivity(commits.map((c) => c.committedAt)),
    repoCount: repositories.length,
    languageCount: aggregateLanguages(repositories).length,
    stars: repositories.reduce((a, r) => a + r.stars, 0),
    skillCount: detectSkills(dependencies).length,
  });

  const unlocked = achievements.filter((a) => a.unlocked).length;
  const pct = Math.round((unlocked / achievements.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Achievements"
        title="Milestones"
        description="Badges earned from your real GitHub activity."
      />

      <div className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-zinc-300">
            <span className="text-2xl font-semibold text-white">{unlocked}</span> / {achievements.length} unlocked
          </span>
          <span className="text-zinc-500">{pct}%</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-white/[0.05]">
          <div className="h-2 rounded-full bg-[#338ced]" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((a) => (
          <div
            key={a.id}
            className={`rounded-2xl border p-5 ${
              a.unlocked
                ? "border-[#d28e05]/40 bg-gradient-to-br from-[#d28e05]/10 to-[#191919]"
                : "border-white/[0.07] bg-[#191919]"
            }`}
          >
            <div className="flex items-start justify-between">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  a.unlocked ? "bg-[#d28e05]/20 text-[#f2a600]" : "bg-white/[0.04] text-zinc-600"
                }`}
              >
                {a.unlocked ? <Trophy size={18} /> : <Lock size={16} />}
              </div>
              <span className={`text-xs ${a.unlocked ? "text-[#f2a600]" : "text-zinc-500"}`}>
                {a.unlocked ? "Unlocked" : `${a.progress} / ${a.goal}`}
              </span>
            </div>
            <p className={`mt-4 font-medium ${a.unlocked ? "text-white" : "text-zinc-300"}`}>{a.title}</p>
            <p className="mt-0.5 text-sm text-zinc-500">{a.description}</p>
            {!a.unlocked && (
              <div className="mt-3 h-1.5 rounded-full bg-white/[0.05]">
                <div className="h-1.5 rounded-full bg-zinc-500" style={{ width: `${(a.progress / a.goal) * 100}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
