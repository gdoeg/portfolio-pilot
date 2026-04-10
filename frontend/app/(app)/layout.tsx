"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import Sidebar from "@/components/layout/Sidebar";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { token, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !token) {
      router.replace("/login");
    }
  }, [token, isLoading, router]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsOpen(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (isLoading || !token) {
    return null;
  }

  return (
    <div className="page-grid relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute left-0 top-0 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl" />
      <Navbar isSidebarOpen={isOpen} onMenuToggle={() => setIsOpen((current) => !current)} />
      <div className="relative z-10 flex flex-1 overflow-hidden px-4 pb-4 sm:px-4 sm:pb-4 md:px-6 xl:px-8 2xl:px-10">
        <Sidebar
          isOpen={isOpen}
          isCollapsed={isCollapsed}
          onClose={() => setIsOpen(false)}
          onToggleCollapse={() => setIsCollapsed((current) => !current)}
        />
        <main
          className={cn(
            "min-w-0 flex-1 overflow-y-auto transition-all duration-300",
            isCollapsed ? "md:pl-4 xl:pl-6 2xl:pl-8" : "md:pl-4 lg:pl-6 xl:pl-8 2xl:pl-10",
          )}
        >
          <div className="w-full py-5 sm:py-6 lg:py-8 xl:py-10 2xl:py-12">{children}</div>
        </main>
      </div>
    </div>
  );
}
