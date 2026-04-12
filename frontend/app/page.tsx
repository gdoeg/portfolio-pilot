import Link from "next/link";
import { ArrowRight, Bot, ChartColumnBig, FlaskConical, ShieldCheck, Sparkles } from "lucide-react";

import PublicShell from "@/components/layout/PublicShell";
import { buttonVariants } from "@/components/ui/buttonVariants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { FadeIn, FadeInItem, FadeInStagger } from "@/components/ui/motion";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: ChartColumnBig,
    title: "Institution-grade analytics",
    desc: "Track performance, diversification, and drawdown with a single premium control plane.",
  },
  {
    icon: Bot,
    title: "Portfolio co-pilot",
    desc: "Use natural language to interrogate allocations, rebalance scenarios, and market exposure.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by design",
    desc: "Glass-smooth UX backed by private portfolio data boundaries and audit-friendly architecture.",
  },
];

export default function LandingPage() {
  return (
    <PublicShell>
      <main className="relative z-10 flex-1 pb-16 sm:pb-20 lg:pb-24">
        <section className="px-4 pb-12 pt-2 sm:px-6 sm:pb-14 sm:pt-4 lg:px-8 lg:pb-16">
          <div className="mx-auto grid max-w-7xl gap-10 lg:min-h-[calc(100vh-13rem)] lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-12 xl:gap-14">
            <FadeIn className="mx-auto flex max-w-3xl flex-col items-center text-center lg:mx-0 lg:max-w-2xl lg:items-start lg:text-left xl:max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-sky-100 backdrop-blur-xl sm:mb-5 sm:text-xs">
                <Sparkles className="size-3.5 text-violet-300" />
                Premium AI portfolio workspace
              </div>
              <h1 className="max-w-4xl text-3xl font-semibold leading-[1.02] text-white sm:text-4xl lg:text-5xl xl:text-6xl">
                A premium control room for
                <span className="text-gradient-premium"> modern wealth management</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-6 text-slate-300 sm:mt-5 sm:text-base sm:leading-7 lg:text-lg lg:leading-8">
                PortfolioPilot combines live analytics, AI guidance, and elegant portfolio operations in a single SaaS experience built to feel fast, precise, and expensive.
              </p>
              <div className="mt-6 flex w-full flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}
                >
                  Start for free
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "w-full sm:w-auto")}
                >
                  Preview dashboard
                </Link>
              </div>
            </FadeIn>

            <FadeIn delay={0.12} className="relative mx-auto w-full max-w-xl lg:mx-0 lg:max-w-none">
              <Card className="glass-panel-strong glow-border overflow-hidden" glow>
                <CardHeader className="pb-2 sm:pb-3">
                  <CardDescription>Live portfolio signal</CardDescription>
                  <CardTitle className="text-xl sm:text-2xl lg:text-[1.75rem]">$4.82M AUM monitored</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pb-4 sm:space-y-4 sm:pb-4">
                  <div className="rounded-[24px] border border-white/10 bg-white/6 p-4 backdrop-blur-xl sm:p-4">
                    <div className="flex items-end justify-between gap-4">
                      {[38, 62, 48, 72, 54, 88, 76].map((height, index) => (
                        <div key={height} className="flex flex-1 flex-col gap-2">
                          <div
                            className="rounded-t-2xl bg-[linear-gradient(180deg,rgba(96,165,250,0.95),rgba(124,58,237,0.8))] shadow-[0_10px_30px_rgba(59,130,246,0.25)]"
                            style={{ height: `${height * 1.45}px` }}
                          />
                          <span className="text-center text-[11px] uppercase tracking-[0.18em] text-slate-500">
                            Q{index + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
                    {[
                      ["AI confidence", "98.4%"],
                      ["Rebalance drift", "1.8%"],
                      ["Risk regime", "Low beta"],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-[22px] border border-white/10 bg-slate-950/45 p-4 sm:p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
                        <p className="mt-2 text-base font-semibold text-white sm:text-lg">{value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </section>

        <section className="px-4 pb-8 sm:px-6 sm:pb-10 lg:px-8">
          <FadeIn className="mx-auto max-w-7xl">
            <div className="flex items-start gap-4 rounded-2xl border border-sky-400/20 bg-sky-950/30 px-5 py-4 backdrop-blur-xl sm:items-center sm:px-6 sm:py-5">
              <FlaskConical className="mt-0.5 size-5 shrink-0 text-sky-400 sm:mt-0 sm:size-6" />
              <p className="text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
                <span className="font-semibold text-white">Paper trading platform.</span>{" "}
                PortfolioPilot simulates a real brokerage account using live market data. No real money is used.
              </p>
            </div>
          </FadeIn>
        </section>

        <section className="px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8">
          <FadeInStagger className="mx-auto grid max-w-7xl gap-4 sm:gap-4 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <FadeInItem key={feature.title}>
                  <Card interactive glow className="h-full">
                    <CardHeader className="pb-1 sm:pb-2">
                      <div className="mb-3 flex size-10 items-center justify-center rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.2),rgba(56,189,248,0.18))] text-sky-100 sm:size-12">
                        <Icon className="size-5 sm:size-6" />
                      </div>
                      <CardTitle className="text-lg sm:text-xl">{feature.title}</CardTitle>
                      <CardDescription className="text-sm leading-6 sm:text-base sm:leading-7">{feature.desc}</CardDescription>
                    </CardHeader>
                  </Card>
                </FadeInItem>
              );
            })}
          </FadeInStagger>
        </section>
      </main>

      <footer className="px-4 pb-8 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl text-center text-xs uppercase tracking-[0.22em] text-slate-500">
          © PortfolioPilot. Premium portfolio intelligence.
        </div>
      </footer>
    </PublicShell>
  );
}
