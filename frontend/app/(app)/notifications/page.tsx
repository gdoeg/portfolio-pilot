"use client";

import { Bell } from "lucide-react";

import AlertsPanel from "@/components/alerts/AlertsPanel";
import GuestBanner from "@/components/layout/GuestBanner";
import { FadeIn } from "@/components/ui/motion";
import { useAuth } from "@/context/AuthContext";

export default function NotificationsPage() {
  const { token, user } = useAuth();
  const isAuthenticated = Boolean(token || user);

  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-sky-100 backdrop-blur-xl">
              <Bell className="size-3.5 text-violet-300" />
              Price alerts
            </div>
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Notifications</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              Set price alerts and get notified when a stock hits your target.
            </p>
          </div>
        </div>
      </FadeIn>

      {!isAuthenticated && (
        <FadeIn>
          <GuestBanner message="Sign in to create price alerts and get notified when your targets hit." />
        </FadeIn>
      )}

      <FadeIn>
        <AlertsPanel isGuestMode={!isAuthenticated} />
      </FadeIn>
    </div>
  );
}
