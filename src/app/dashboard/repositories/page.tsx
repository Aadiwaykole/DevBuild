import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { aggregateLanguages, getRepositories } from "@/lib/dashboardData";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import RepositoryList from "@/components/dashboard/RepositoryList";
import { languageColorMap } from "@/components/dashboard/charts/theme";

export default async function RepositoriesPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/");

  const repositories = await getRepositories(current.user.id);

  // Same language → color mapping as the Tech Stack page
  const languageColors = languageColorMap(aggregateLanguages(repositories));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Repositories"
        title="Your repositories"
        description="Search, filter and open a repository for a detailed breakdown."
      />
      {repositories.length === 0 ? (
        <EmptyState title="No repositories synced" description="Sync your GitHub data to see your repositories here." />
      ) : (
        <RepositoryList
          languageColors={languageColors}
          repos={repositories.map((r) => ({
            id: r.id,
            name: r.name,
            description: r.description,
            language: r.language,
            stars: r.stars,
            forks: r.forks,
            commits: r._count.commits,
            updatedAt: r.githubUpdatedAt?.toISOString() ?? null,
          }))}
        />
      )}
    </div>
  );
}
