"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/login", label: "Login" },
  { href: "/signup", label: "Signup" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/ai", label: "AI Assistant" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function PublicNavbar() {
  const pathname = usePathname();
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const isOpen = openPathname === pathname;

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="mx-auto max-w-7xl">
        <div className="relative overflow-visible rounded-[30px] border border-white/12 bg-[linear-gradient(180deg,rgba(9,14,29,0.72),rgba(15,23,42,0.52))] shadow-[0_18px_60px_rgba(2,6,23,0.42),0_0_0_1px_rgba(255,255,255,0.04)] backdrop-blur-2xl">
          <div className="pointer-events-none absolute -left-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-violet-400/18 blur-3xl" />
          <div className="pointer-events-none absolute -right-8 top-2 h-20 w-20 rounded-full bg-sky-400/18 blur-3xl" />

          <div className="relative flex min-h-16 items-center justify-between px-4 py-3 sm:px-5">
            <Link href="/" className="text-lg font-semibold tracking-tight text-white">
              Portfolio<span className="text-gradient-premium">Pilot</span>
            </Link>

            <nav className="hidden items-center gap-2 md:flex">
              {navItems.map((item) => {
                const active = isActivePath(pathname, item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "rounded-full border px-4 py-2 text-sm font-medium transition backdrop-blur-xl",
                      active
                        ? "border-sky-300/25 bg-white/10 text-white shadow-[0_0_30px_rgba(56,189,248,0.14)]"
                        : "border-transparent text-slate-300 hover:border-white/10 hover:bg-white/8 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 md:hidden">
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
                onClick={() => setOpenPathname(isOpen ? null : pathname)}
              >
                {isOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </Button>
            </div>
          </div>

          {isOpen ? (
            <div className="relative border-t border-white/10 px-4 pb-4 pt-3 md:hidden">
              <nav className="flex flex-col gap-2">
                {navItems.map((item) => {
                  const active = isActivePath(pathname, item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "rounded-2xl border px-4 py-3 text-sm font-medium transition",
                        active
                          ? "border-sky-300/25 bg-white/10 text-white shadow-[0_0_24px_rgba(56,189,248,0.12)]"
                          : "border-white/8 bg-white/4 text-slate-300 hover:bg-white/8 hover:text-white"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}