"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Search } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";

type NavbarProps = {
  isSidebarOpen: boolean;
  onMenuToggle: () => void;
};

export default function Navbar({ isSidebarOpen, onMenuToggle }: NavbarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const pageLabel = pathname
    .split("/")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" / ");

  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
  const displayName = fullName || user?.username || user?.email || "Guest";
  const displayEmail = user?.email ?? "Not signed in";
  const initialsSource = fullName || user?.username || user?.email || "Guest";
  const initials = initialsSource
    .split(/\s+|@|_|\./)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "G";

  return (
    <header className="relative z-20 h-16 px-4 pt-0 sm:h-auto sm:px-6 sm:pt-6">
      <div className="mx-auto w-full">
        <div className="glass-panel flex h-16 items-center justify-between rounded-[28px] px-4 py-2.5 sm:h-auto sm:min-h-14 sm:px-4 lg:px-5 xl:min-h-16 xl:px-6 xl:py-3 2xl:px-7">
          <div className="flex min-w-0 shrink-0 items-center gap-2.5 pr-3 sm:gap-3 xl:gap-4 xl:pr-4">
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

          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3 xl:gap-4">
            <div className="hidden min-w-0 flex-1 xl:flex xl:max-w-96 2xl:max-w-md">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-500 xl:left-4 xl:size-4" />
                <Input
                  className="h-10 w-full pl-10 xl:h-12 xl:rounded-[22px] xl:pl-12 xl:text-sm"
                  placeholder="Search portfolios, holdings, AI insights"
                />
              </div>
            </div>
            <Button variant="secondary" size="icon-sm" aria-label="Notifications" className="xl:size-12 xl:rounded-2xl" asChild>
              <Link href="/notifications"><Bell className="size-4 xl:size-5" /></Link>
            </Button>
            <Link href="/settings" className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/6 px-2 py-1.5 backdrop-blur-xl transition-colors hover:bg-white/10 xl:gap-3 xl:px-2.5 xl:py-2" aria-label="Settings">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-white xl:text-sm">{displayName}</p>
                <p className="text-xs text-slate-400 xl:text-sm">{displayEmail}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,rgba(124,58,237,0.95),rgba(56,189,248,0.9))] text-xs font-semibold text-white shadow-[0_12px_30px_rgba(76,92,255,0.35)] sm:h-10 sm:w-10 xl:h-11 xl:w-11 xl:text-sm 2xl:h-12 2xl:w-12">
                {initials}
              </div>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
