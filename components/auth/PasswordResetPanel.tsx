import Link from "next/link";
import * as Types from "@/components/types";

export const PasswordResetPanel = (props: Types.PasswordResetPanelProps) => {
  return (
    <div className="h-full flex flex-col justify-center">
      <div className="m-6 absolute top-0">
        <Link href="/" className="logo font-semibold">
          💥 RestPad.io
        </Link>
      </div>
      <div className="mx-16">
        <h1 className="text-3xl mb-2 font-bold text-[#232323]">
          {props.title}
        </h1>
        <p className="text-sm text-[#969696]">{props.description}</p>
        {props.children}
        <div className="mt-4 text-center text-sm">
          <Link href="/auth" className="text-blue-600 hover:text-blue-900">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
