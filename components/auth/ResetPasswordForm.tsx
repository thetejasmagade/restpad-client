"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { supabase } from "@/utils/supabaseClient";
import { authErrorMessage } from "@/utils/authErrorMessage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PasswordResetPanel } from "./PasswordResetPanel";
import * as Types from "@/components/types";

const MIN_PASSWORD_LENGTH = 8;

export const ResetPasswordForm = ({
  tokenHash,
}: Types.ResetPasswordFormProps) => {
  const router = useRouter();

  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [linkInvalid, setLinkInvalid] = useState<boolean>(!tokenHash);
  const [verified, setVerified] = useState<boolean>(false);
  const [unconfirmedPassword, setUnconfirmedPassword] = useState<string>("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
      );
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    // Verifying spends the link and signs the user in, so it waits for submit:
    // email scanners that open the link can't use it up, and leaving the page
    // doesn't leave the user signed in. If the new password is then rejected,
    // a retry must skip this step.
    if (!verified) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });
      if (error) {
        setLoading(false);
        if (error.code === "otp_expired") setLinkInvalid(true);
        else toast.error(authErrorMessage(error));
        return;
      }
      setVerified(true);
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    // If the last response was lost, the password may have been saved anyway.
    // Retrying it then fails as "same password", which means the reset worked.
    const alreadySaved =
      updateError?.code === "same_password" && password === unconfirmedPassword;
    if (updateError && !alreadySaved) {
      setLoading(false);
      if (updateError.name === "AuthRetryableFetchError") {
        setUnconfirmedPassword(password);
      }
      toast.error(authErrorMessage(updateError));
      return;
    }

    const { error: signOutError } = await supabase.auth.signOut({
      scope: "others",
    });
    if (signOutError) {
      toast.warning(
        "Password updated, but your other devices may still be signed in."
      );
    } else {
      toast.success("Password updated.");
    }
    router.replace("/app");
  };

  if (linkInvalid) {
    return (
      <PasswordResetPanel
        title="Link not valid"
        description="This reset link is invalid or has expired."
      >
        <Button
          asChild
          className="mt-6 w-full bg-[#2a4680] hover:bg-blue-950"
        >
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </PasswordResetPanel>
    );
  }

  return (
    <PasswordResetPanel
      title="Reset password"
      description={`Choose a new password of at least ${MIN_PASSWORD_LENGTH} characters.`}
    >
      <form className="mt-6" onSubmit={handleSubmit}>
        <label htmlFor="new-password">
          New password <span className="text-red-500">*</span>
        </label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 mb-4 w-full border-2 bg-gray-50 border-gray-300 focus:border-blue-800"
        />
        <label htmlFor="confirm-password">
          Confirm password <span className="text-red-500">*</span>
        </label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="mt-2 mb-8 w-full border-2 bg-gray-50 border-gray-300 focus:border-blue-800"
        />
        <Button
          type="submit"
          disabled={loading || !password || !confirmPassword}
          className="w-full bg-[#2a4680] hover:bg-blue-950"
        >
          {loading ? "Saving..." : "Set new password"}
        </Button>
      </form>
    </PasswordResetPanel>
  );
};
