import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import {
  aggregateLanguages,
  computeActivity,
  detectSkills,
  getCommits,
  getDependencies,
  getRepositories,
} from "@/lib/dashboardData";

export async function GET() {
  const current = await getCurrentUser();

  if (!current) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const history = await prisma.aIInsight.findMany({
    where: { userId: current.user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return Response.json({ insights: history });
}

export async function POST() {
  const current = await getCurrentUser();

  if (!current) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const userId = current.user.id;

    // Build the profile from synced database data instead of live GitHub calls.
    const [repositories, commits, dependencies] = await Promise.all([
      getRepositories(userId),
      getCommits(userId),
      getDependencies(userId),
    ]);

    if (repositories.length === 0) {
      return Response.json(
        { error: "No synced data yet. Sync your GitHub data first." },
        { status: 400 }
      );
    }

    const languages = Object.fromEntries(
      aggregateLanguages(repositories).map((l) => [l.language, `${l.percent.toFixed(1)}%`])
    );

    const skills = detectSkills(dependencies).map((s) => `${s.name} (${s.category}, ${s.repos} repos)`);

    const timeline = computeActivity(commits.map((c) => c.committedAt)).allMonths.map((m) => ({
      month: m.key,
      commits: m.commits,
    }));

    const repositorySummary = repositories.slice(0, 40).map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stars,
      forks: repo.forks,
      commits: repo._count.commits,
    }));

    const body = { skills, languages, timeline };

    const prompt = `
You are analyzing a software developer's GitHub profile.

Your job is to identify realistic developer growth patterns from the provided GitHub data.

Do not invent technologies, skills, projects, or experience that are not supported by the data.

Developer Skills:
${JSON.stringify(body.skills, null, 2)}

Language Usage:
${JSON.stringify(body.languages, null, 2)}

Repositories:
${JSON.stringify(repositorySummary, null, 2)}

Development Timeline:
${JSON.stringify(body.timeline, null, 2)}

Analyze:

1. The developer's main development focus.
2. The strongest demonstrated skill based on the available evidence.
3. A reasonable next learning area based on their existing technology stack.
4. A concise summary of their development journey.
5. Three practical recommendations for improving as a developer.

Consider:
- Repeated technologies across repositories
- Programming languages
- Repository topics
- Project descriptions
- Development activity
- Commit activity
- Technology progression

Return ONLY valid JSON.

Use exactly this structure:

{
  "developmentFocus": "string",
  "strongestSkill": "string",
  "nextLearningArea": "string",
  "summary": "string",
  "recommendations": [
    "string",
    "string",
    "string"
  ]
}

Keep the recommendations practical and specific.

Do not claim professional experience unless the GitHub data clearly supports it.
`;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.3,
        }),
      }
    );

if (!response.ok) {
  const errorText = await response.text();

  console.error(
    "OpenRouter error:",
    response.status,
    errorText
  );

  return Response.json(
    {
      error: "OpenRouter request failed",
      status: response.status,
      details: errorText,
    },
    { status: 500 }
  );
}

    const data = await response.json();

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return Response.json(
        { error: "AI returned an empty response" },
        { status: 500 }
      );
    }

    let insights;

    try {
      const cleanedContent = content
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

      const jsonStart = cleanedContent.indexOf("{");
      const jsonEnd = cleanedContent.lastIndexOf("}");

      if (jsonStart === -1 || jsonEnd === -1) {
        throw new Error("No JSON object found");
      }

      const jsonContent = cleanedContent.slice(
        jsonStart,
        jsonEnd + 1
      );

      insights = JSON.parse(jsonContent);
    } catch {
      console.error("Invalid AI JSON:", content);

      return Response.json(
        { error: "AI returned invalid JSON" },
        { status: 500 }
      );
    }

    const saved = await prisma.aIInsight.create({
      data: {
        userId,
        developmentFocus: String(insights.developmentFocus ?? ""),
        strongestSkill: String(insights.strongestSkill ?? ""),
        nextLearningArea: String(insights.nextLearningArea ?? ""),
        summary: String(insights.summary ?? ""),
        recommendations: Array.isArray(insights.recommendations)
          ? insights.recommendations.map(String)
          : [],
      },
    });

    return Response.json({
      insights: saved,
    });
  } catch (error) {
    console.error("AI insights error:", error);

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}