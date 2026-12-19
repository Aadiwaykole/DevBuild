import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/ui";
import AIInsights from "@/components/dashboard/AIInsights";

export default async function InsightsPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/");

  const history = await prisma.aIInsight.findMany({
    where: { userId: current.user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Insights"
        title="Your developer profile"
        description="An AI read of your GitHub history. Results are saved so you can compare them over time."
      />
      <AIInsights
        initial={history.map((h) => ({ ...h, createdAt: h.createdAt.toISOString() }))}
      />
    </div>
  );
}
