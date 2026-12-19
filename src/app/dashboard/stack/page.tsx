import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import {
  aggregateLanguages,
  detectSkills,
  getDependencies,
  getRepositories,
  topDependencies,
} from "@/lib/dashboardData";
import { Card, EmptyState, PageHeader } from "@/components/dashboard/ui";
import { LanguageDonut } from "@/components/dashboard/charts/Charts";
import { SERIES } from "@/components/dashboard/charts/theme";

const CATEGORY_ORDER = ["Frontend", "Backend", "Database", "AI", "Tooling"];

function formatBytes(bytes: number) {
  if (bytes > 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes > 1_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  return `${bytes} B`;
}

export default async function StackPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/");

  const [repositories, dependencies] = await Promise.all([
    getRepositories(current.user.id),
    getDependencies(current.user.id),
  ]);

  const languages = aggregateLanguages(repositories);
  const skills = detectSkills(dependencies);
  const topDeps = topDependencies(dependencies, 12);
  const maxDep = topDeps[0]?.repos || 1;

  if (languages.length === 0 && skills.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="Tech Stack" title="Your technology stack" />
        <EmptyState title="No stack data yet" description="Sync your GitHub data to detect languages and technologies." />
      </div>
    );
  }

  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    skills: skills.filter((s) => s.category === category),
  })).filter((g) => g.skills.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tech Stack"
        title="Your technology stack"
        description="Languages from your code and technologies detected from package.json dependencies."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="Language share" description="By bytes of code">
          <LanguageDonut data={languages} />
        </Card>

        <Card className="lg:col-span-3" title="Language breakdown" description="Size and number of repositories">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500">
                  <th className="pb-2 font-medium">Language</th>
                  <th className="pb-2 font-medium">Share</th>
                  <th className="pb-2 text-right font-medium">Code</th>
                  <th className="pb-2 text-right font-medium">Repos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {languages.slice(0, 12).map((l, i) => (
                  <tr key={l.language}>
                    <td className="py-2 pr-3 text-zinc-200">{l.language}</td>
                    <td className="w-1/2 py-2 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-white/[0.05]">
                          <div
                            className="h-1.5 rounded-full"
                            style={{
                              width: `${Math.max(l.percent, 1)}%`,
                              background: i < 7 ? SERIES[i] : "#5c5c5c",
                            }}
                          />
                        </div>
                        <span className="w-12 text-right tabular-nums text-zinc-400">{l.percent.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="py-2 text-right tabular-nums text-zinc-400">{formatBytes(l.bytes)}</td>
                    <td className="py-2 text-right tabular-nums text-zinc-400">{l.repos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card title="Detected skills" description="Based on the libraries your projects depend on">
        {grouped.length === 0 ? (
          <p className="text-sm text-zinc-500">No package.json dependencies found in your synced repositories.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {grouped.map((group) => (
              <div key={group.category} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{group.category}</p>
                <ul className="mt-3 space-y-2">
                  {group.skills.map((s) => (
                    <li key={s.name} className="flex items-center justify-between text-sm">
                      <span className="text-zinc-200">{s.name}</span>
                      <span className="text-xs text-zinc-500">
                        {s.repos} repo{s.repos === 1 ? "" : "s"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      {topDeps.length > 0 && (
        <Card title="Most used packages" description="Number of repositories that depend on each package">
          <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
            {topDeps.map((d) => (
              <li key={d.name}>
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate font-mono text-xs text-zinc-200">{d.name}</span>
                  <span className="tabular-nums text-xs text-zinc-500">{d.repos}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-white/[0.05]">
                  <div className="h-1.5 rounded-full bg-[#338ced]" style={{ width: `${(d.repos / maxDep) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
