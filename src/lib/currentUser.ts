import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Resolves the signed-in user's database record.
 * Uses the GitHub id stored in the session; older sessions without it
 * fall back to one GitHub API call. Cached per request.
 */
export const getCurrentUser = cache(async () => {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return null;
  }

  let githubId = session.githubId;

  if (!githubId) {
    const response = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        Accept: "application/vnd.github+json",
      },
    });

    if (!response.ok) {
      return null;
    }

    const githubUser = await response.json();
    githubId = String(githubUser.id);
  }

  const user = await prisma.user.findUnique({
    where: { githubId },
  });

  if (!user) {
    return null;
  }

  return { session, user };
});
