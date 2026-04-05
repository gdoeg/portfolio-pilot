"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// TODO: Replace static user with auth context / session
const user = { name: "Jane Doe", email: "jane@example.com", initials: "JD" };

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="flex h-14 items-center justify-between border-b border-[#1e2d45] bg-[#0a1020] px-6">
      {/* Brand */}
      <Link href="/dashboard" className="text-lg font-bold tracking-tight text-white">
        Portfolio<span className="text-emerald-400">Pilot</span>
      </Link>

      {/* Right actions */}
      <div className="flex items-center gap-4">
        {/* TODO: Add notification bell with badge */}
        <button
          aria-label="Notifications"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-[#1e2d45] hover:text-white"
        >
          🔔
        </button>

        {/* Current page breadcrumb (mobile fallback) */}
        <span className="hidden text-xs text-slate-500 sm:block">
          {pathname}
        </span>

        {/* User avatar */}
        <div className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
          {user.initials}
        </div>
      </div>
    </header>
  );
}
