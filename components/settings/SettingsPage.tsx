"use client";
import { FormEvent, ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, LogOut, MonitorSmartphone, Sparkles, UserRound } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabaseClient";
import { authErrorMessage } from "@/utils/authErrorMessage";
import { listMockApis } from "@/utils/mockApis";
import { useDefaultAppStore } from "@/store/useDefaultAppStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/base/UserAvatar";

const MIN_PASSWORD_LENGTH = 8;
const MAX_NAME_LENGTH = 80;
// The service's limits for every Mock API owner.
const MAX_MOCK_APIS = 5;
const LIMITS = ["20 columns per Mock API", "1,000 records per Mock API"];

type Result = { ok: boolean; message: string } | null;

const Section = ({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: typeof UserRound;
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section
    aria-labelledby={id}
    className="rounded-xl border border-slate-200 bg-white shadow-sm"
  >
    <header className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
        <Icon size={16} aria-hidden />
      </span>
      <div>
        <h2 id={id} className="font-semibold text-slate-900">
          {title}
        </h2>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </header>
    <div className="px-5 py-5">{children}</div>
  </section>
);

const Field = ({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="text-sm font-medium text-slate-700">
      {label}
    </label>
    {children}
    {hint && <p className="text-xs text-slate-500">{hint}</p>}
  </div>
);

/** A form's outcome, read out by screen readers. */
const Outcome = ({ result }: { result: Result }) =>
  result ? (
    <p
      role={result.ok ? "status" : "alert"}
      className={`text-sm ${result.ok ? "text-emerald-700" : "text-red-600"}`}
    >
      {result.message}
    </p>
  ) : (
    <p role="status" className="sr-only" />
  );

const ProfileSection = ({ user }: { user: User | null }) => {
  const { userInfo, updateUserInfo } = useDefaultAppStore();
  const [name, setName] = useState(userInfo.fullName ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  // The name arrives after the first render.
  useEffect(() => setName(userInfo.fullName ?? ""), [userInfo.fullName]);

  const trimmed = name.trim();
  const changed = trimmed !== (userInfo.fullName ?? "");

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed) return setResult({ ok: false, message: "Enter your name." });
    setBusy(true);
    setResult(null);
    const { error } = await supabase.auth.updateUser({
      data: { display_name: trimmed },
    });
    setBusy(false);
    if (error) return setResult({ ok: false, message: authErrorMessage(error) });
    updateUserInfo({ ...userInfo, fullName: trimmed });
    setName(trimmed);
    setResult({ ok: true, message: "Profile saved." });
  };

  const since = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        dateStyle: "long",
      })
    : null;

  return (
    <Section
      id="profile"
      icon={UserRound}
      title="Profile"
      description="How you appear in RestPad."
    >
      <div className="mb-5 flex items-center gap-4">
        <UserAvatar name={trimmed || userInfo.fullName} className="h-16 w-16" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">
            {userInfo.fullName}
          </p>
          <p className="truncate text-sm text-slate-500">{userInfo.email}</p>
          {since && (
            <p className="text-xs text-slate-400">Member since {since}</p>
          )}
        </div>
      </div>
      <form onSubmit={save} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="full-name"
            label="Full name"
            hint="Your avatar is drawn from your name."
          >
            <Input
              id="full-name"
              autoComplete="name"
              maxLength={MAX_NAME_LENGTH}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setResult(null);
              }}
            />
          </Field>
          <Field
            id="email"
            label="Email"
            hint="You sign in with this address. It can't be changed yet."
          >
            <Input
              id="email"
              value={userInfo.email}
              readOnly
              className="bg-slate-50 text-slate-500"
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy || !changed}>
            {busy ? "Saving..." : "Save profile"}
          </Button>
          <Outcome result={result} />
        </div>
      </form>
    </Section>
  );
};

const PlanSection = () => {
  const { userInfo } = useDefaultAppStore();
  const [count, setCount] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    listMockApis()
      .then((mockApis) => setCount(mockApis.length))
      .catch(() => setFailed(true));
  }, []);

  const used = Math.min(count ?? 0, MAX_MOCK_APIS);

  return (
    <Section
      id="plan"
      icon={Sparkles}
      title="Plan and usage"
      description="What your plan includes and how much of it you use."
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-700">
          You are on the{" "}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
            {userInfo.plan}
          </span>{" "}
          plan.
        </p>
        <Link
          href="/app/mock-apis"
          className="rounded text-sm font-medium text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          Manage Mock APIs
        </Link>
      </div>
      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-sm">
          <span className="font-medium text-slate-700">Mock APIs</span>
          <span className="text-slate-500">
            {failed
              ? "Couldn't load"
              : count === null
              ? "Loading..."
              : `${count} of ${MAX_MOCK_APIS}`}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Mock APIs used"
          aria-valuemin={0}
          aria-valuemax={MAX_MOCK_APIS}
          aria-valuenow={count ?? undefined}
          className="h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className={`h-full rounded-full transition-all ${
              used >= MAX_MOCK_APIS ? "bg-red-500" : "bg-emerald-500"
            }`}
            style={{ width: `${(used / MAX_MOCK_APIS) * 100}%` }}
          />
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
        {LIMITS.map((limit) => (
          <li
            key={limit}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1"
          >
            {limit}
          </li>
        ))}
      </ul>
    </Section>
  );
};

const PasswordSection = () => {
  const { userInfo } = useDefaultAppStore();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  const fail = (message: string) => setResult({ ok: false, message });

  const change = async (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    if (!current) return fail("Enter your current password.");
    if (next.length < MIN_PASSWORD_LENGTH)
      return fail(
        `The new password must be at least ${MIN_PASSWORD_LENGTH} characters.`
      );
    if (next !== confirm) return fail("The new passwords do not match.");

    setBusy(true);
    // Signing in again proves the current password, so a borrowed,
    // signed-in device can't take over the account.
    const { error: checkError } = await supabase.auth.signInWithPassword({
      email: userInfo.email,
      password: current,
    });
    if (checkError) {
      setBusy(false);
      return fail(
        checkError.code === "invalid_credentials"
          ? "Your current password is not right."
          : authErrorMessage(checkError)
      );
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) {
      setBusy(false);
      return fail(authErrorMessage(error));
    }
    const { error: signOutError } = await supabase.auth.signOut({
      scope: "others",
    });
    setBusy(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    setResult({
      ok: true,
      message: signOutError
        ? "Password changed, but your other devices may still be signed in."
        : "Password changed. Your other devices were signed out.",
    });
  };

  return (
    <Section
      id="password"
      icon={KeyRound}
      title="Password"
      description="Changing it signs you out on your other devices."
    >
      <form onSubmit={change} className="space-y-4" noValidate>
        <div className="max-w-sm">
          <Field id="current-password" label="Current password">
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="new-password"
            label="New password"
            hint={`At least ${MIN_PASSWORD_LENGTH} characters, with letters and digits.`}
          >
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </Field>
          <Field id="confirm-password" label="Confirm new password">
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? "Changing..." : "Change password"}
          </Button>
          <Outcome result={result} />
        </div>
      </form>
    </Section>
  );
};

const SessionsSection = () => {
  const router = useRouter();
  const [busy, setBusy] = useState<"local" | "global" | null>(null);
  const [result, setResult] = useState<Result>(null);

  const signOut = async (scope: "local" | "global") => {
    setBusy(scope);
    setResult(null);
    const { error } = await supabase.auth.signOut({ scope });
    if (error) {
      setBusy(null);
      return setResult({ ok: false, message: authErrorMessage(error) });
    }
    router.push("/auth");
  };

  return (
    <Section
      id="sessions"
      icon={MonitorSmartphone}
      title="Sessions"
      description="Where you are signed in."
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          Lost a device, or signed in somewhere public? Sign out everywhere,
          this device included.
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!!busy}
            onClick={() => signOut("local")}
          >
            <LogOut size={16} className="mr-2" aria-hidden />
            {busy === "local" ? "Signing out..." : "Sign out"}
          </Button>
          <Button
            variant="destructive"
            disabled={!!busy}
            onClick={() => signOut("global")}
          >
            {busy === "global" ? "Signing out..." : "Sign out everywhere"}
          </Button>
        </div>
      </div>
      <div className="mt-3">
        <Outcome result={result} />
      </div>
    </Section>
  );
};

/** The signed-in user's profile, plan, password and sessions. */
export const SettingsPage = () => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Profile and settings
        </h1>
        <p className="text-sm text-slate-500">
          Manage your profile, plan, password and sessions.
        </p>
      </div>
      <ProfileSection user={user} />
      <PlanSection />
      <PasswordSection />
      <SessionsSection />
    </div>
  );
};
