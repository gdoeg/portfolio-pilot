import Link from "next/link";

// TODO: Wire up to POST /api/auth/login
export default function LoginPage() {
  return (
    <div className="w-full max-w-sm">
      <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-8">
        <h1 className="mb-1 text-xl font-semibold text-white">Welcome back</h1>
        <p className="mb-6 text-sm text-slate-400">
          Sign in to your account to continue
        </p>

        {/* TODO: Replace with controlled form + React Hook Form */}
        <form className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Email
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#1e2d45] bg-[#0a1020] px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#1e2d45] bg-[#0a1020] px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-slate-400">
              <input type="checkbox" className="accent-emerald-400" />
              Remember me
            </label>
            <a href="#" className="text-emerald-400 hover:underline">
              Forgot password?
            </a>
          </div>

          {/* TODO: Add loading state */}
          <button
            type="submit"
            className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-400 active:scale-95"
          >
            Sign in
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-xs text-slate-500">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-emerald-400 hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
