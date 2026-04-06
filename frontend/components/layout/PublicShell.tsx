import { cn } from "@/lib/utils";

import PublicNavbar from "@/components/layout/PublicNavbar";

export default function PublicShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="page-grid relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.2),transparent_55%)]" />
      <div className="pointer-events-none absolute left-0 top-24 h-72 w-72 rounded-full bg-violet-500/12 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-20 h-72 w-72 rounded-full bg-sky-400/12 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />

      <PublicNavbar />

      <div className={cn("relative z-10 flex min-h-screen flex-col pt-24 sm:pt-28", className)}>
        {children}
      </div>
    </div>
  );
}