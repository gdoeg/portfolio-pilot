import PublicShell from "@/components/layout/PublicShell";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PublicShell className="pb-10">
      <div className="flex flex-1 items-center px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 mx-auto w-full max-w-7xl rounded-[32px] border border-white/10 bg-slate-950/35 p-4 shadow-[0_30px_100px_rgba(2,6,23,0.55)] backdrop-blur-2xl sm:p-4 lg:p-6">
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div className="hidden rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(124,58,237,0.16),rgba(56,189,248,0.08))] p-6 lg:block xl:p-8">
              <span className="text-2xl font-semibold tracking-tight text-white xl:text-3xl">
                Portfolio<span className="text-gradient-premium">Pilot</span>
              </span>
              <h2 className="mt-6 text-3xl font-semibold leading-tight text-white xl:text-4xl">
                Premium portfolio workflows for ambitious investors.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-6 text-slate-300 xl:text-base xl:leading-7">
                Streamline portfolio tracking, get sharper AI insight, and manage risk from a workspace designed like a modern fintech terminal.
              </p>
            </div>
            <div className="flex justify-center">{children}</div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
