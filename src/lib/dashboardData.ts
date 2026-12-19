import { cache } from "react";
import { prisma } from "@/lib/prisma";

/* ------------------------------------------------------------------ */
/* Loaders                                                             */
/* ------------------------------------------------------------------ */

export const getRepositories = cache(async (userId: string) => {
  return prisma.repository.findMany({
    where: { userId },
    orderBy: { githubUpdatedAt: "desc" },
    include: {
      _count: { select: { commits: true, dependencies: true } },
      languages: true,
    },
  });
});

export const getCommits = cache(async (userId: string) => {
  return prisma.commit.findMany({
    where: { repository: { userId } },
    orderBy: { committedAt: "desc" },
    select: {
      id: true,
      message: true,
      committedAt: true,
      repository: { select: { id: true, name: true } },
    },
  });
});

export const getDependencies = cache(async (userId: string) => {
  return prisma.dependency.findMany({
    where: { repository: { userId } },
    select: { name: true, type: true, repositoryId: true },
  });
});

/* ------------------------------------------------------------------ */
/* Date helpers                                                        */
/* ------------------------------------------------------------------ */

export function dayKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "2-digit",
  });
}

/* ------------------------------------------------------------------ */
/* Activity statistics                                                 */
/* ------------------------------------------------------------------ */

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function computeActivity(dates: Date[]) {
  const daily: Record<string, number> = {};
  const monthly: Record<string, number> = {};
  const weekday = new Array(7).fill(0) as number[];
  const hourly = new Array(24).fill(0) as number[];

  for (const date of dates) {
    const day = dayKey(date);
    daily[day] = (daily[day] || 0) + 1;
    const month = monthKey(date);
    monthly[month] = (monthly[month] || 0) + 1;
    weekday[date.getDay()]++;
    hourly[date.getHours()]++;
  }

  // Streaks
  const activeDays = Object.keys(daily).sort();
  let longestStreak = 0;
  let run = 0;
  let previous: Date | null = null;

  for (const key of activeDays) {
    const current = new Date(`${key}T00:00:00`);
    if (previous && current.getTime() - previous.getTime() === 86_400_000) {
      run++;
    } else {
      run = 1;
    }
    longestStreak = Math.max(longestStreak, run);
    previous = current;
  }

  let currentStreak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  // A streak still counts if today has no commits yet.
  if (!daily[dayKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daily[dayKey(cursor)]) {
    currentStreak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Last 12 months, including empty ones
  const months: { key: string; label: string; commits: number }[] = [];
  const start = new Date();
  start.setDate(1);
  start.setMonth(start.getMonth() - 11);
  for (let i = 0; i < 12; i++) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const key = monthKey(d);
    months.push({ key, label: monthLabel(key), commits: monthly[key] || 0 });
  }

  // All months since the first commit (for the long timeline)
  const allMonths: { key: string; label: string; commits: number }[] = [];
  if (dates.length > 0) {
    const first = dates.reduce((a, b) => (a < b ? a : b));
    const d = new Date(first.getFullYear(), first.getMonth(), 1);
    const end = new Date();
    while (d <= end) {
      const key = monthKey(d);
      allMonths.push({ key, label: monthLabel(key), commits: monthly[key] || 0 });
      d.setMonth(d.getMonth() + 1);
    }
  }

  const busiestDayEntry = Object.entries(daily).sort((a, b) => b[1] - a[1])[0];
  const busiestWeekday = weekday.indexOf(Math.max(...weekday));
  const busiestHour = hourly.indexOf(Math.max(...hourly));

  const now = Date.now();
  const last30 = dates.filter((d) => now - d.getTime() <= 30 * 86_400_000).length;
  const prev30 = dates.filter((d) => {
    const age = now - d.getTime();
    return age > 30 * 86_400_000 && age <= 60 * 86_400_000;
  }).length;

  return {
    total: dates.length,
    daily,
    months,
    allMonths,
    weekday: WEEKDAYS.map((label, i) => ({ label, commits: weekday[i] })),
    hourly: hourly.map((commits, hour) => ({ hour, commits })),
    activeDays: activeDays.length,
    longestStreak,
    currentStreak,
    busiestDay: busiestDayEntry
      ? { date: busiestDayEntry[0], commits: busiestDayEntry[1] }
      : null,
    busiestWeekday: dates.length ? WEEKDAYS[busiestWeekday] : null,
    busiestHour: dates.length ? busiestHour : null,
    last30,
    prev30,
  };
}

export type ActivityStats = ReturnType<typeof computeActivity>;

/* ------------------------------------------------------------------ */
/* Languages                                                           */
/* ------------------------------------------------------------------ */

export function aggregateLanguages(
  repos: { languages: { language: string; bytes: number }[] }[]
) {
  const totals: Record<string, { bytes: number; repos: number }> = {};

  for (const repo of repos) {
    for (const { language, bytes } of repo.languages) {
      totals[language] ??= { bytes: 0, repos: 0 };
      totals[language].bytes += bytes;
      totals[language].repos++;
    }
  }

  const sum = Object.values(totals).reduce((a, b) => a + b.bytes, 0);

  return Object.entries(totals)
    .map(([language, v]) => ({
      language,
      bytes: v.bytes,
      repos: v.repos,
      percent: sum ? (v.bytes / sum) * 100 : 0,
    }))
    .sort((a, b) => b.bytes - a.bytes);
}

/* ------------------------------------------------------------------ */
/* Skill detection from real dependencies                              */
/* ------------------------------------------------------------------ */

const SKILL_RULES: { match: RegExp; name: string; category: string }[] = [
  { match: /^react$/, name: "React", category: "Frontend" },
  { match: /^next$/, name: "Next.js", category: "Frontend" },
  { match: /^vue$/, name: "Vue", category: "Frontend" },
  { match: /^svelte$|^@sveltejs\/kit$/, name: "Svelte", category: "Frontend" },
  { match: /^@angular\/core$/, name: "Angular", category: "Frontend" },
  { match: /^tailwindcss$/, name: "Tailwind CSS", category: "Frontend" },
  { match: /^framer-motion$|^motion$/, name: "Framer Motion", category: "Frontend" },
  { match: /^three$|^@react-three\/fiber$/, name: "Three.js", category: "Frontend" },
  { match: /^recharts$|^chart\.js$|^d3$/, name: "Data visualization", category: "Frontend" },
  { match: /^redux$|^@reduxjs\/toolkit$|^zustand$|^jotai$/, name: "State management", category: "Frontend" },
  { match: /^@tanstack\/react-query$|^swr$/, name: "Data fetching", category: "Frontend" },
  { match: /^express$/, name: "Express", category: "Backend" },
  { match: /^@nestjs\/core$/, name: "NestJS", category: "Backend" },
  { match: /^fastify$|^hono$|^koa$/, name: "Node web servers", category: "Backend" },
  { match: /^graphql$|^@apollo\//, name: "GraphQL", category: "Backend" },
  { match: /^socket\.io|^ws$/, name: "WebSockets", category: "Backend" },
  { match: /^next-auth$|^@auth\/|^passport|^jsonwebtoken$|^@clerk\//, name: "Authentication", category: "Backend" },
  { match: /^stripe$/, name: "Payments (Stripe)", category: "Backend" },
  { match: /^prisma$|^@prisma\/client$/, name: "Prisma", category: "Database" },
  { match: /^mongoose$|^mongodb$/, name: "MongoDB", category: "Database" },
  { match: /^pg$|^postgres$|^@neondatabase\//, name: "PostgreSQL", category: "Database" },
  { match: /^mysql2?$/, name: "MySQL", category: "Database" },
  { match: /^redis$|^ioredis$/, name: "Redis", category: "Database" },
  { match: /^drizzle-orm$/, name: "Drizzle ORM", category: "Database" },
  { match: /^firebase$|^firebase-admin$/, name: "Firebase", category: "Database" },
  { match: /^@supabase\//, name: "Supabase", category: "Database" },
  { match: /^openai$|^@anthropic-ai\/sdk$|^langchain$|^@langchain\/|^ai$/, name: "AI / LLM APIs", category: "AI" },
  { match: /^typescript$/, name: "TypeScript", category: "Tooling" },
  { match: /^eslint$/, name: "ESLint", category: "Tooling" },
  { match: /^prettier$/, name: "Prettier", category: "Tooling" },
  { match: /^vite$/, name: "Vite", category: "Tooling" },
  { match: /^webpack$/, name: "Webpack", category: "Tooling" },
  { match: /^jest$|^vitest$|^mocha$|^@testing-library\//, name: "Testing", category: "Tooling" },
  { match: /^playwright$|^@playwright\/test$|^cypress$/, name: "E2E testing", category: "Tooling" },
  { match: /^zod$|^yup$|^joi$/, name: "Schema validation", category: "Tooling" },
];

export function detectSkills(
  dependencies: { name: string; repositoryId: string }[]
) {
  const found: Record<string, { name: string; category: string; repos: Set<string> }> = {};

  for (const dep of dependencies) {
    for (const rule of SKILL_RULES) {
      if (rule.match.test(dep.name)) {
        found[rule.name] ??= { name: rule.name, category: rule.category, repos: new Set() };
        found[rule.name].repos.add(dep.repositoryId);
      }
    }
  }

  return Object.values(found)
    .map((s) => ({ name: s.name, category: s.category, repos: s.repos.size }))
    .sort((a, b) => b.repos - a.repos || a.name.localeCompare(b.name));
}

export function topDependencies(
  dependencies: { name: string; repositoryId: string }[],
  limit = 12
) {
  const counts: Record<string, Set<string>> = {};
  for (const dep of dependencies) {
    (counts[dep.name] ??= new Set()).add(dep.repositoryId);
  }
  return Object.entries(counts)
    .map(([name, repos]) => ({ name, repos: repos.size }))
    .sort((a, b) => b.repos - a.repos || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export function computeAchievements(input: {
  activity: ActivityStats;
  repoCount: number;
  languageCount: number;
  stars: number;
  skillCount: number;
}) {
  const { activity } = input;
  const nightCommits = activity.hourly
    .filter((h) => h.hour >= 22 || h.hour < 5)
    .reduce((a, b) => a + b.commits, 0);
  const morningCommits = activity.hourly
    .filter((h) => h.hour >= 5 && h.hour < 9)
    .reduce((a, b) => a + b.commits, 0);
  const weekendCommits = activity.weekday[0].commits + activity.weekday[6].commits;

  const list = [
    { id: "first-commit", title: "First Steps", description: "Make your first commit", progress: activity.total, goal: 1 },
    { id: "commits-100", title: "Centurion", description: "Reach 100 commits", progress: activity.total, goal: 100 },
    { id: "commits-500", title: "Committed", description: "Reach 500 commits", progress: activity.total, goal: 500 },
    { id: "streak-7", title: "On a Roll", description: "Code 7 days in a row", progress: activity.longestStreak, goal: 7 },
    { id: "streak-30", title: "Unstoppable", description: "Code 30 days in a row", progress: activity.longestStreak, goal: 30 },
    { id: "repos-10", title: "Builder", description: "Own 10 repositories", progress: input.repoCount, goal: 10 },
    { id: "polyglot", title: "Polyglot", description: "Use 5 programming languages", progress: input.languageCount, goal: 5 },
    { id: "stack", title: "Full Toolbox", description: "Use 10 detected technologies", progress: input.skillCount, goal: 10 },
    { id: "stars-10", title: "Rising Star", description: "Earn 10 stars", progress: input.stars, goal: 10 },
    { id: "night-owl", title: "Night Owl", description: "25 commits between 10pm and 5am", progress: nightCommits, goal: 25 },
    { id: "early-bird", title: "Early Bird", description: "25 commits between 5am and 9am", progress: morningCommits, goal: 25 },
    { id: "weekender", title: "Weekend Warrior", description: "50 weekend commits", progress: weekendCommits, goal: 50 },
  ];

  return list.map((a) => ({
    ...a,
    progress: Math.min(a.progress, a.goal),
    unlocked: a.progress >= a.goal,
  }));
}
