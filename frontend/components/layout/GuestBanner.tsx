"use client";

import Link from "next/link";

interface GuestBannerProps {
  message?: string;
}

export default function GuestBanner({ message }: GuestBannerProps) {
  const text = message ?? "You are viewing demo data. Sign in to unlock full features.";

  return (
    <div className="flex flex-col gap-2 rounded-[22px] border border-amber-400/30 bg-amber-400/8 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <p className="text-sm text-amber-200">
        <span className="font-semibold">Guest Mode</span> — {text}
      </p>
      <Link
        href="/login"
        className="shrink-0 rounded-full border border-amber-400/40 bg-amber-400/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-amber-100 transition hover:bg-amber-400/20"
      >
        Sign In
      </Link>
    </div>
  );
}
