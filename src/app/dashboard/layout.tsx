import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCurrentUser } from "@/lib/currentUser";
import Sidebar from "@/components/dashboard/Sidebar";
import SyncGithubButton from "@/components/dashboard/SyncGithubButton";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    redirect("/");
  }

  const current = await getCurrentUser();

  if (!current) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-zinc-100 lg:flex">
      <Sidebar
        name={session.user?.name}
        username={current.user.username}
        image={session.user?.image}
      />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 hidden items-center justify-end border-b border-white/[0.07] bg-[#0b0b0b]/80 px-8 py-3 backdrop-blur lg:flex">
          <SyncGithubButton />
        </header>
        <div className="border-b border-white/[0.07] px-4 py-3 lg:hidden">
          <SyncGithubButton />
        </div>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
