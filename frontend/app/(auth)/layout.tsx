export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#080d1a] px-4">
      <div className="mb-8 text-center">
        <span className="text-2xl font-bold tracking-tight text-white">
          Portfolio<span className="text-emerald-400">Pilot</span>
        </span>
      </div>
      {children}
    </div>
  );
}
