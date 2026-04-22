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

export default function SignupPage() {
  const { register } = useAuth();
  // firstName and lastName are collected for UX but the current backend
  // UserCreate schema only accepts email + password.
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await register(email, password);
    } catch (err) {
      console.error("Registration failed", err);
      setError(getUserFriendlyError(err, "Registration failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <FadeIn className="w-full max-w-md lg:max-w-lg">
      <Card className="glass-panel-strong" glow>
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">Create account</CardTitle>
          <CardDescription className="text-sm leading-6 sm:text-base sm:leading-7">Launch your premium investing workspace in minutes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pb-4">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  First name
                </label>
                <Input
                  type="text"
                  placeholder="Jane"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Last name
                </label>
                <Input
                  type="text"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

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
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
              />
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <p className="text-xs leading-6 text-slate-500">
              By signing up you agree to our <a href="#" className="text-sky-300 hover:text-sky-200">Terms of Service</a> and <a href="#" className="text-sky-300 hover:text-sky-200">Privacy Policy</a>.
            </p>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Creating account…" : "Create account"}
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
