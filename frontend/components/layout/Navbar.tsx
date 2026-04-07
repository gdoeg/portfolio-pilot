"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// TODO: Replace static user with auth context / session
const user = { name: "Jane Doe", email: "jane@example.com", initials: "JD" };

export default function Navbar() {
  const pathname = usePathname();

  return (
<<<<<<< Updated upstream
    <header className="relative z-20 h-16 px-4 pt-0 sm:h-auto sm:px-6 sm:pt-6">
      <div className="mx-auto max-w-[512px]">
        <div className="glass-panel flex h-16 items-center justify-between rounded-[28px] px-4 py-2.5 sm:h-auto sm:min-h-14 sm:px-4 lg:px-5 xl:min-h-16 xl:px-6 xl:py-3 2xl:px-7">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3 xl:gap-4">
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
              className="md:hidden"
              onClick={onMenuToggle}
            >
              <Menu className="size-4" />
            </Button>
            <Link href="/dashboard" className="shrink-0 text-base font-semibold tracking-tight text-white sm:text-lg xl:text-xl">
              Portfolio<span className="text-gradient-premium">Pilot</span>
            </Link>
            <span className="hidden rounded-full border border-white/10 bg-white/6 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-400 lg:inline-flex xl:px-3 xl:py-1 xl:text-xs">
              {pageLabel || "Workspace"}
            </span>
          </div>
=======
    <header className="flex h-14 items-center justify-between border-b border-[#1e2d45] bg-[#0a1020] px-6">
      {/* Brand */}
      <Link href="/dashboard" className="text-lg font-bold tracking-tight text-white">
        Portfolio<span className="text-emerald-400">Pilot</span>
      </Link>
>>>>>>> Stashed changes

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
