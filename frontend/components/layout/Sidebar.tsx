"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, Bot, ChartColumnBig, LogOut, PanelLeftClose, PanelLeftOpen, Settings, TrendingUp, Wallet, X } from "lucide-react";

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
          "glass-panel fixed left-4 top-16 z-50 flex h-[calc(100dvh-4rem)] shrink-0 flex-col rounded-[30px] px-3.5 py-3.5 transition-all duration-300 md:relative md:left-auto md:top-auto md:z-10 md:mt-1 md:h-full",
          isOpen ? "translate-x-0" : "-translate-x-[calc(100%+1rem)] md:translate-x-0",
          isCollapsed ? "w-[min(18rem,calc(100vw-2rem))] md:w-20 lg:w-20 lg:px-2.5" : "w-[min(18rem,calc(100vw-2rem))] md:w-20 lg:w-48 xl:w-52 2xl:w-56",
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

        <div className="mb-2.5 hidden lg:flex lg:justify-end">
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

        <nav className="mt-3 flex flex-col gap-1.5 xl:mt-4 xl:gap-2 2xl:mt-4">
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
                  "group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-all duration-300 xl:gap-3 xl:rounded-[22px] xl:px-3.5 xl:py-2.5 xl:text-[15px] 2xl:gap-3.5 2xl:px-3.5 2xl:py-3 2xl:text-base",
                  "md:justify-center md:px-0 lg:justify-start lg:px-3 xl:px-3.5 2xl:px-3.5",
                  isCollapsed && "lg:justify-center lg:px-0",
                  isActive
                    ? "border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.18),rgba(56,189,248,0.12))] text-white shadow-[0_14px_34px_rgba(15,23,42,0.32)]"
                    : "border border-transparent text-slate-400 hover:border-white/8 hover:bg-white/6 hover:text-white",
                )}
              >
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl xl:size-8 xl:rounded-2xl 2xl:size-9", isActive ? "bg-white/10 text-sky-100" : "bg-slate-950/50 text-slate-400 group-hover:text-sky-100")}>
                  <Icon className="size-4.5 xl:size-5" />
                </span>
                <span className={cn("truncate transition-all duration-300 md:hidden lg:block", isCollapsed && "lg:w-0 lg:opacity-0")}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={cn("mt-auto space-y-2.5 rounded-[24px] border border-white/10 bg-white/6 transition-all duration-300", isCollapsed ? "p-3 md:px-2.5 md:py-3" : "p-3.5 md:px-3 md:py-3 xl:space-y-2.5 xl:p-3.5 2xl:p-4")}>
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
