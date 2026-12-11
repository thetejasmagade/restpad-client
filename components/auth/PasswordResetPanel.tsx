import Link from "next/link";
import * as Types from "@/components/types";

export const PasswordResetPanel = (props: Types.PasswordResetPanelProps) => {
  return (
    <div className="flex min-h-full flex-col justify-center py-8 lg:py-16">
      <div className="mx-6 mb-8 sm:mx-16 lg:absolute lg:top-0 lg:m-6">
        <Link href="/" className="logo font-semibold">
          💥 RestPad.io
        </Link>
      </div>
      <div className="mx-6 sm:mx-16 lg:mx-auto lg:w-[80%] lg:max-w-md">
        <h1 className="text-3xl mb-2 font-semibold tracking-tight text-slate-900">
          {props.title}
        </h1>
        <p className="text-sm text-slate-500">{props.description}</p>
        {props.children}
        <div className="mt-4 text-center text-sm">
          <Link href="/auth" className="text-primary hover:text-orange-900">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
