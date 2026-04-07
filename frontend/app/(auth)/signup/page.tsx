import Link from "next/link";

// TODO: Wire up to POST /api/auth/register
export default function SignupPage() {
  return (
    <div className="w-full max-w-sm">
      <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-8">
        <h1 className="mb-1 text-xl font-semibold text-white">Create account</h1>
        <p className="mb-6 text-sm text-slate-400">
          Start managing your portfolio today
        </p>

        {/* TODO: Replace with controlled form + React Hook Form + Zod validation */}
        <form className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                First name
              </label>
              <input
                type="text"
                placeholder="Jane"
                className="w-full rounded-lg border border-[#1e2d45] bg-[#0a1020] px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Last name
              </label>
              <input
                type="text"
                placeholder="Doe"
                className="w-full rounded-lg border border-[#1e2d45] bg-[#0a1020] px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30"
              />
            </div>
          </div>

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
              placeholder="Min. 8 characters"
              className="w-full rounded-lg border border-[#1e2d45] bg-[#0a1020] px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/30"
            />
          </div>

          <p className="text-xs text-slate-500">
            By signing up you agree to our{" "}
            <a href="#" className="text-emerald-400 hover:underline">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" className="text-emerald-400 hover:underline">
              Privacy Policy
            </a>
            .
          </p>

          {/* TODO: Add loading state */}
          <button
            type="submit"
            className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-400 active:scale-95"
          >
            Create account
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="text-emerald-400 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
