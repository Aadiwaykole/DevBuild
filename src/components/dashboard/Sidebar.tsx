"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  Activity,
  FolderGit2,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
  { href: "/dashboard/stack", label: "Tech Stack", icon: Layers },
  { href: "/dashboard/repositories", label: "Repositories", icon: FolderGit2 },
  { href: "/dashboard/achievements", label: "Achievements", icon: Trophy },
  { href: "/dashboard/insights", label: "AI Insights", icon: Sparkles },
];

export default function Sidebar({
  name,
  username,
  image,
}: {
  name?: string | null;
  username: string;
  image?: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  const nav = (
    <nav className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-2.5 px-3 py-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-black">
          D
        </div>
        <span className="font-semibold text-white">DevBuild</span>
      </Link>

      <ul className="mt-8 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                isActive(href)
                  ? "bg-white/[0.08] font-medium text-white"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-auto rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
        <div className="flex items-center gap-3">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-9 w-9 rounded-full" />
          ) : (
            <div className="h-9 w-9 rounded-full bg-zinc-800" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{name ?? username}</p>
            <p className="truncate text-xs text-zinc-500">@{username}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Sign out"
            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.07] bg-[#0b0b0b]/90 px-4 py-3 backdrop-blur lg:hidden">
        <span className="font-semibold text-white">DevBuild</span>
        <button onClick={() => setOpen(true)} className="text-zinc-300" aria-label="Open menu">
          <Menu size={20} />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 border-r border-white/[0.07] bg-[#0f0f0f] p-4">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 text-zinc-400"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
            {nav}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-white/[0.07] bg-[#0f0f0f] p-4 lg:block">
        {nav}
      </aside>
    </>
  );
}
