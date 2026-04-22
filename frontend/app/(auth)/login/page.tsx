"use client";

import { useState } from "react";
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
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyError } from "@/lib/errors";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      console.error("Login failed", err);
      setError(getUserFriendlyError(err, "Login failed. Please check your credentials."));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <FadeIn className="w-full max-w-md lg:max-w-lg">
      <Card className="glass-panel-strong" glow>
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">Welcome back</CardTitle>
          <CardDescription className="text-sm leading-6 sm:text-base sm:leading-7">Sign in to access your premium portfolio workspace.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pb-4">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Email
              </label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Password
              </label>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <div className="flex items-center justify-between text-xs text-slate-400">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" className="size-4 rounded border-white/20 bg-slate-950/50 accent-violet-400" />
                Remember me
              </label>
              <a href="#" className="text-sky-300 transition hover:text-sky-200">
                Forgot password?
              </a>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in…" : "Sign in"}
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
