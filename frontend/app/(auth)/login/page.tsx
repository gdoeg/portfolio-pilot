import Link from "next/link";

import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { FadeIn } from "@/components/ui/motion";

// TODO: Wire up to POST /api/auth/login
export default function LoginPage() {
  return (
    <FadeIn className="w-full max-w-md lg:max-w-lg">
      <Card className="glass-panel-strong" glow>
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">Welcome back</CardTitle>
          <CardDescription className="text-sm leading-6 sm:text-base sm:leading-7">Sign in to access your premium portfolio workspace.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pb-4">
          <form className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Email
              </label>
              <Input type="email" placeholder="you@example.com" />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Password
              </label>
              <Input type="password" placeholder="••••••••" />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" className="size-4 rounded border-white/20 bg-slate-950/50 accent-violet-400" />
                Remember me
              </label>
              <a href="#" className="text-sky-300 transition hover:text-sky-200">
                Forgot password?
              </a>
            </div>

            <Button type="submit" className="w-full">
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-sm text-slate-500">
        Don&apos;t have an account? <Link href="/signup" className="text-sky-300 hover:text-sky-200">Sign up</Link>
      </p>
    </FadeIn>
  );
}
