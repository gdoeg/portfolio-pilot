"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, Bot, ChartColumnBig, LayoutDashboard, LogOut, PanelLeftClose, PanelLeftOpen, Settings, TrendingUp, Wallet, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: ChartColumnBig },
  { href: "/portfolio", label: "Portfolio", icon: Wallet },
  { href: "/market", label: "Market", icon: TrendingUp },
  { href: "/ai", label: "AI Assistant", icon: Bot },
  { href: "/notifications", label: "Alerts", icon: Bell },
];

type SidebarProps = {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
};

export default function Sidebar({ isOpen, isCollapsed, onClose, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const isAuthenticated = Boolean(token || user);

  const handleFooterAction = () => {
    onClose();

    if (isAuthenticated) {
      logout();
      return;
    }

    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/");
  };

  return (
    <>
      <div
        aria-hidden="true"
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm transition-all duration-300 md:hidden",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "glass-panel fixed left-4 top-16 z-50 flex h-[calc(100dvh-4rem)] shrink-0 flex-col rounded-[30px] px-4 py-4 transition-all duration-300 md:relative md:left-auto md:top-auto md:z-10 md:mt-1 md:h-full",
          isOpen ? "translate-x-0" : "-translate-x-[calc(100%+1rem)] md:translate-x-0",
          isCollapsed ? "w-[min(18rem,calc(100vw-2rem))] md:w-20 lg:w-20 lg:px-2.5" : "w-[min(18rem,calc(100vw-2rem))] md:w-20 lg:w-64 xl:w-72 2xl:w-80",
        )}
      >
        <div className="mb-3 flex items-center justify-between md:hidden">
          <Link href="/dashboard" onClick={onClose} className="text-base font-semibold tracking-tight text-white">
            Portfolio<span className="text-gradient-premium">Pilot</span>
          </Link>
          <Button variant="secondary" size="icon-sm" aria-label="Close sidebar" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <div className="mb-3 hidden lg:flex lg:justify-end">
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="xl:size-10 xl:rounded-2xl"
            onClick={onToggleCollapse}
          >
            {isCollapsed ? <PanelLeftOpen className="size-4 xl:size-5" /> : <PanelLeftClose className="size-4 xl:size-5" />}
          </Button>
        </div>

        <div className={cn("rounded-[24px] border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.18),rgba(56,189,248,0.08))] transition-all duration-300", isCollapsed ? "p-3 md:px-2.5 md:py-3" : "p-4 md:px-3 md:py-3 lg:p-4 xl:p-4 2xl:p-5")}>
          <div className={cn("flex items-start gap-3 md:justify-center lg:justify-start", isCollapsed && "lg:justify-center")}>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-sky-100">
              <LayoutDashboard className="size-5" />
            </div>
            <div className={cn("min-w-0 md:hidden", !isCollapsed && "lg:block", isCollapsed && "lg:hidden")}>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400 xl:text-[13px]">Command center</p>
              <p className="mt-1.5 text-base font-semibold text-white xl:text-lg 2xl:text-xl">Monitor capital with AI-grade clarity</p>
            </div>
          </div>
        </div>

        <nav className="mt-5 flex flex-col gap-2 xl:mt-6 xl:gap-2.5 2xl:mt-7">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm transition-all duration-300 xl:gap-3.5 xl:rounded-[22px] xl:px-4 xl:py-3 xl:text-[15px] 2xl:gap-4 2xl:px-4 2xl:py-3.5 2xl:text-base",
                  "md:justify-center md:px-0 lg:justify-start lg:px-3.5 xl:px-4 2xl:px-4",
                  isCollapsed && "lg:justify-center lg:px-0",
                  isActive
                    ? "border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.18),rgba(56,189,248,0.12))] text-white shadow-[0_14px_34px_rgba(15,23,42,0.32)]"
                    : "border border-transparent text-slate-400 hover:border-white/8 hover:bg-white/6 hover:text-white",
                )}
              >
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl xl:size-9 xl:rounded-2xl 2xl:size-10", isActive ? "bg-white/10 text-sky-100" : "bg-slate-950/50 text-slate-400 group-hover:text-sky-100")}>
                  <Icon className="size-4.5 xl:size-5" />
                </span>
                <span className={cn("truncate transition-all duration-300 md:hidden lg:block", isCollapsed && "lg:w-0 lg:opacity-0")}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={cn("mt-auto space-y-3 rounded-[24px] border border-white/10 bg-white/6 transition-all duration-300", isCollapsed ? "p-3 md:px-2.5 md:py-3" : "p-4 md:px-3 md:py-3 xl:space-y-3 xl:p-4 2xl:p-5")}>
          <p className={cn("text-xs uppercase tracking-[0.18em] text-slate-500 xl:text-[13px] md:hidden", !isCollapsed && "lg:block", isCollapsed && "lg:hidden")}>Workspace actions</p>
          <Link
            href="/settings"
            title={isCollapsed ? "Settings" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm text-slate-300 transition-all duration-300 hover:bg-white/8 hover:text-white xl:gap-3.5 xl:px-4 xl:py-2.5 xl:text-[15px] 2xl:text-base",
              "md:justify-center md:px-0 lg:justify-start lg:px-3 xl:px-4",
              isCollapsed && "lg:justify-center lg:px-0",
            )}
          >
            <Settings className="size-4 shrink-0 xl:size-[1.15rem]" />
            <span className={cn("truncate transition-all duration-300 md:hidden lg:block", isCollapsed && "lg:w-0 lg:opacity-0")}>Settings</span>
          </Link>
          <Button
            variant="ghost"
            title={isCollapsed ? (isAuthenticated ? "Log out" : "Back") : undefined}
            onClick={handleFooterAction}
            className={cn(
              "h-10 w-full px-3 text-sm text-slate-300 transition-all duration-300 xl:h-11 xl:px-4 xl:text-[15px] 2xl:text-base",
              "md:justify-center md:px-0 lg:justify-start lg:px-3 xl:px-4",
              isCollapsed && "lg:justify-center lg:px-0",
            )}
          >
            {isAuthenticated ? <LogOut className="size-4 shrink-0 xl:size-[1.15rem]" /> : <ArrowLeft className="size-4 shrink-0 xl:size-[1.15rem]" />}
            <span className={cn("truncate transition-all duration-300 md:hidden lg:block", isCollapsed && "lg:w-0 lg:opacity-0")}>
              {isAuthenticated ? "Log out" : "Back"}
            </span>
          </Button>
        </div>
      </aside>
    </>
  );
}
