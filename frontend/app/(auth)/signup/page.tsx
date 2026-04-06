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

// TODO: Wire up to POST /api/auth/register
export default function SignupPage() {
  return (
    <FadeIn className="w-full max-w-md lg:max-w-lg">
      <Card className="glass-panel-strong" glow>
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">Create account</CardTitle>
          <CardDescription className="text-sm leading-6 sm:text-base sm:leading-7">Launch your premium investing workspace in minutes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pb-4">
          <form className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  First name
                </label>
                <Input type="text" placeholder="Jane" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Last name
                </label>
                <Input type="text" placeholder="Doe" />
              </div>
            </div>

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
              <Input type="password" placeholder="Minimum 8 characters" />
            </div>

            <p className="text-xs leading-6 text-slate-500">
              By signing up you agree to our <a href="#" className="text-sky-300 hover:text-sky-200">Terms of Service</a> and <a href="#" className="text-sky-300 hover:text-sky-200">Privacy Policy</a>.
            </p>

            <Button type="submit" className="w-full">
              Create account
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account? <Link href="/login" className="text-sky-300 hover:text-sky-200">Sign in</Link>
      </p>
    </FadeIn>
  );
}
