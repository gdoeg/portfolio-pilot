"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Settings } from "lucide-react";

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
import { users } from "@/lib/apiClient";
import { getUserFriendlyError } from "@/lib/errors";

type SettingsFormState = {
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  cash_balance: string;
  email_notifications_enabled: boolean;
  password: string;
};

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

export default function SettingsPage() {
  const { token, user, syncUser } = useAuth();
  const [form, setForm] = useState<SettingsFormState>({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    cash_balance: formatCurrency(0),
    email_notifications_enabled: true,
    password: "",
  });
  const [initialValues, setInitialValues] = useState<Omit<SettingsFormState, "password"> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!token && !user) {
      setIsLoading(false);
      return;
    }

    if (!user) {
      return;
    }

    setError(null);

    const nextValues = {
      first_name: user.first_name ?? "",
      last_name: user.last_name ?? "",
      username: user.username ?? "",
      email: user.email,
      cash_balance: formatCurrency(user.cash_balance),
      email_notifications_enabled: user.email_notifications_enabled,
    };

    setInitialValues(nextValues);
    setForm({ ...nextValues, password: "" });
    setIsLoading(false);
  }, [token, user]);

  const isDirty = useMemo(() => {
    if (!initialValues) {
      return false;
    }

    return (
      form.first_name !== initialValues.first_name ||
      form.last_name !== initialValues.last_name ||
      form.username !== initialValues.username ||
      form.email_notifications_enabled !== initialValues.email_notifications_enabled ||
      form.password.length > 0
    );
  }, [form, initialValues]);

  function updateField<K extends keyof SettingsFormState>(field: K, value: SettingsFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const firstName = form.first_name.trim();
    const lastName = form.last_name.trim();
    const username = form.username.trim();
    const password = form.password.trim();

    if (!firstName || !lastName) {
      setError("First name and last name are required.");
      return;
    }

    if (password && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSaving(true);

    try {
      const payload: {
        first_name: string;
        last_name: string;
        email_notifications_enabled: boolean;
        username?: string;
        password?: string;
      } = {
        first_name: firstName,
        last_name: lastName,
        email_notifications_enabled: form.email_notifications_enabled,
      };

      if (username) {
        payload.username = username;
      }

      if (password) {
        payload.password = password;
      }

      const updatedProfile = await users.updateMe(payload);
      syncUser(updatedProfile);
      setInitialValues({
        first_name: updatedProfile.first_name ?? "",
        last_name: updatedProfile.last_name ?? "",
        username: updatedProfile.username ?? "",
        email: updatedProfile.email,
        cash_balance: formatCurrency(updatedProfile.cash_balance),
        email_notifications_enabled: updatedProfile.email_notifications_enabled,
      });
      setForm({
        first_name: updatedProfile.first_name ?? "",
        last_name: updatedProfile.last_name ?? "",
        username: updatedProfile.username ?? "",
        email: updatedProfile.email,
        cash_balance: formatCurrency(updatedProfile.cash_balance),
        email_notifications_enabled: updatedProfile.email_notifications_enabled,
        password: "",
      });
      setSuccess("Profile updated successfully.");
    } catch (err) {
      console.error("Failed to update profile", err);
      setError(getUserFriendlyError(err, "Failed to update your profile."));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Settings</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              Manage your account preferences and application settings.
            </p>
          </div>
        </div>
      </FadeIn>

      <FadeIn>
        {!token && !user ? (
          <div className="flex flex-col items-center justify-center rounded-[28px] border border-white/10 bg-white/4 px-6 py-16 text-center backdrop-blur-xl">
            <Settings className="mb-4 size-10 text-slate-500" />
            <p className="text-lg font-medium text-slate-300">Sign in to manage your profile</p>
            <p className="mt-2 text-sm text-slate-500">Your account settings are only available to authenticated users.</p>
            <Button asChild className="mt-6">
              <Link href="/login">Go to login</Link>
            </Button>
          </div>
        ) : isLoading ? (
          <div className="flex min-h-80 items-center justify-center rounded-[28px] border border-white/10 bg-white/4 px-6 py-16 text-center backdrop-blur-xl">
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <LoaderCircle className="size-4 animate-spin" />
              Loading your profile...
            </div>
          </div>
        ) : (
          <Card className="glass-panel-strong" glow>
            <CardHeader>
              <CardTitle>Profile settings</CardTitle>
              <CardDescription>
                Update the details attached to your account. Email and available cash are shown for reference.
              </CardDescription>
            </CardHeader>
            <CardContent className="pb-4">
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      First name
                    </label>
                    <Input
                      value={form.first_name}
                      onChange={(event) => updateField("first_name", event.target.value)}
                      placeholder="Gabby"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Last name
                    </label>
                    <Input
                      value={form.last_name}
                      onChange={(event) => updateField("last_name", event.target.value)}
                      placeholder="Lopez"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Username
                    </label>
                    <Input
                      value={form.username}
                      onChange={(event) => updateField("username", event.target.value)}
                      placeholder="gabbylopez"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Password
                    </label>
                    <Input
                      type="password"
                      value={form.password}
                      onChange={(event) => updateField("password", event.target.value)}
                      placeholder="Leave blank to keep current password"
                    />
                    <p className="mt-2 text-xs text-slate-500">Only enter a password if you want to change it.</p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Email
                    </label>
                    <Input value={form.email} readOnly disabled />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Cash balance
                    </label>
                    <Input value={form.cash_balance} readOnly disabled />
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={form.email_notifications_enabled}
                    onChange={(event) => updateField("email_notifications_enabled", event.target.checked)}
                    className="mt-1 size-4 rounded border-white/20 bg-slate-950/60 text-sky-400 focus:ring-sky-400/50"
                  />
                  <span>
                    <span className="block font-medium text-white">Enable email notifications</span>
                    <span className="mt-1 block text-xs text-slate-400">
                      Send an email when one of your stock price alerts is triggered.
                    </span>
                  </span>
                </label>

                {error && <p className="text-sm text-red-400">{error}</p>}
                {success && <p className="text-sm text-emerald-400">{success}</p>}

                <div className="flex items-center justify-end">
                  <Button type="submit" disabled={!isDirty || isSaving}>
                    {isSaving ? (
                      <span className="flex items-center gap-2">
                        <LoaderCircle className="size-4 animate-spin" />
                        Saving...
                      </span>
                    ) : (
                      "Save Changes"
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </FadeIn>
    </div>
  );
}
