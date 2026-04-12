import { Bell } from "lucide-react";

import { FadeIn } from "@/components/ui/motion";

export default function NotificationsPage() {
  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Notifications</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              Stay up to date with alerts, reminders, and portfolio updates.
            </p>
          </div>
        </div>
      </FadeIn>

      <FadeIn>
        <div className="flex flex-col items-center justify-center rounded-[28px] border border-white/10 bg-white/4 px-6 py-16 text-center backdrop-blur-xl">
          <Bell className="mb-4 size-10 text-slate-500" />
          <p className="text-lg font-medium text-slate-300">No notifications yet</p>
          <p className="mt-2 text-sm text-slate-500">Alerts, reminders, and portfolio updates will appear here.</p>
        </div>
      </FadeIn>
    </div>
  );
}
