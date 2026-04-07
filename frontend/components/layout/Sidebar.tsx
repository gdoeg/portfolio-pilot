"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
<<<<<<< Updated upstream
  { href: "/dashboard", label: "Dashboard", icon: ChartColumnBig },
  { href: "/dashboard", label: "Portfolio", icon: Wallet },
  { href: "/ai", label: "AI Assistant", icon: Bot },
=======
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/portfolio/overview", label: "Portfolio", icon: "💼" },
  { href: "/ai", label: "AI Assistant", icon: "🤖" },
>>>>>>> Stashed changes
  // TODO: Add more nav items (Markets, Alerts, Settings)
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-[#1e2d45] bg-[#0a1020] py-4">
      <nav className="flex flex-col gap-1 px-3">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                isActive
                  ? "bg-emerald-500/10 font-medium text-emerald-400"
                  : "text-slate-400 hover:bg-[#1e2d45] hover:text-white"
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="mt-auto border-t border-[#1e2d45] px-3 pt-4">
        {/* TODO: Wire settings to /settings page */}
        <Link
          href="#"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-[#1e2d45] hover:text-white"
        >
          <span>⚙️</span> Settings
        </Link>
        {/* TODO: Wire logout to auth context */}
        <button className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-[#1e2d45] hover:text-white">
          <span>🚪</span> Log out
        </button>
      </div>
    </aside>
  );
}
