"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, LogOut, Settings } from "lucide-react";
import { supabase } from "@/utils/supabaseClient";
import { useDefaultAppStore } from "@/store/useDefaultAppStore";
import { usePlanStore } from "@/store/usePlanStore";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UserAvatar } from "./UserAvatar";

const itemClass =
  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-slate-700 outline-none transition-colors hover:bg-slate-100 focus-visible:bg-slate-100";

/** The name and avatar in the top bar, opening links to the account. */
export const AccountMenu = () => {
  const router = useRouter();
  const { userInfo } = useDefaultAppStore();
  const plan = usePlanStore((state) => state.plan);
  const [open, setOpen] = useState(false);

  const signOut = async () => {
    setOpen(false);
    // Only this device: signing out everywhere is on the Settings page.
    await supabase.auth.signOut({ scope: "local" });
    router.push("/auth");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="Account menu"
        className="flex items-center gap-3 rounded-lg px-2 py-1 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <span className="hidden flex-col text-right sm:flex">
          <span className="text-xs font-semibold text-slate-700">
            {userInfo.fullName}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {plan ? `${plan.name} plan` : "\u00a0"}
          </span>
        </span>
        <UserAvatar name={userInfo.fullName} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-1.5">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <UserAvatar name={userInfo.fullName} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {userInfo.fullName}
            </p>
            <p className="truncate text-xs text-slate-500">{userInfo.email}</p>
          </div>
        </div>
        <div className="my-1.5 h-px bg-slate-100" />
        <nav aria-label="Account">
          <Link
            href="/app/settings"
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <Settings size={16} aria-hidden />
            Profile and settings
          </Link>
          <Link
            href="/app/mock-apis"
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <Layers size={16} aria-hidden />
            Your Mock APIs
          </Link>
        </nav>
        <div className="my-1.5 h-px bg-slate-100" />
        <button
          type="button"
          onClick={signOut}
          className={`${itemClass} text-red-600 hover:bg-red-50 hover:text-red-700 focus-visible:bg-red-50`}
        >
          <LogOut size={16} aria-hidden />
          Sign out
        </button>
      </PopoverContent>
    </Popover>
  );
};
