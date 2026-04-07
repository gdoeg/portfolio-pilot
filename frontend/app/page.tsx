import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080d1a]">
      {/* Nav */}
      <header className="border-b border-[#1e2d45] px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-white">
            Portfolio<span className="text-emerald-400">Pilot</span>
          </span>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-[#1e2d45] px-4 py-2 text-sm text-slate-300 transition hover:border-emerald-400 hover:text-white"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-400"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-400">
          ✦ AI-powered portfolio management
        </div>
        <h1 className="max-w-3xl text-5xl font-bold leading-tight tracking-tight text-white sm:text-6xl">
          Invest smarter with{" "}
          <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            AI insights
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-slate-400">
          PortfolioPilot gives you real-time analytics, AI-driven recommendations,
          and a clear view of your entire portfolio — all in one place.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400"
          >
            Start for free
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-[#1e2d45] px-6 py-3 text-sm font-semibold text-slate-300 transition hover:border-emerald-400 hover:text-white"
          >
            View demo dashboard →
          </Link>
        </div>

        {/* Feature cards */}
        <div className="mt-24 grid max-w-4xl gap-6 sm:grid-cols-3">
          {[
            {
              icon: "📊",
              title: "Real-time analytics",
              desc: "Track performance, allocation, and risk across all your holdings.",
            },
            {
              icon: "🤖",
              title: "AI assistant",
              desc: "Ask questions about your portfolio and get instant, data-backed answers.",
            },
            {
              icon: "🔒",
              title: "Secure & private",
              desc: "Bank-grade encryption with full control over your financial data.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-6 text-left"
            >
              <div className="mb-3 text-2xl">{f.icon}</div>
              <h3 className="mb-1 font-semibold text-white">{f.title}</h3>
              <p className="text-sm text-slate-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-[#1e2d45] px-6 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PortfolioPilot. All rights reserved.
      </footer>
    </div>
  );
}
