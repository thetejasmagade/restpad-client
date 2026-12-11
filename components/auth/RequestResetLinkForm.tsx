"use client";
import { useState, useEffect, FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/utils/supabaseClient";
import { authErrorMessage } from "@/utils/authErrorMessage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PasswordResetPanel } from "./PasswordResetPanel";

// Matches Supabase's default wait between emails to the same user.
const RESEND_WAIT_SECONDS = 60;

export const RequestResetLinkForm = () => {
  const [email, setEmail] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [requested, setRequested] = useState<boolean>(false);
  const [resendAt, setResendAt] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    // Measured against the clock, because timers pause in a suspended tab.
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  const requestLink = async () => {
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setLoading(false);

    // The email limit may only trigger for real accounts, so showing it would
    // reveal that the account exists.
    if (error && error.code !== "over_email_send_rate_limit") {
      toast.error(authErrorMessage(error));
      return;
    }
    setRequested(true);
    setResendAt(Date.now() + RESEND_WAIT_SECONDS * 1000);
    setSecondsLeft(RESEND_WAIT_SECONDS);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    requestLink();
  };

  if (requested) {
    return (
      <PasswordResetPanel
        title="Check your email"
        description={`If an account exists for ${email.trim()}, we've sent a reset link.`}
      >
        <Button
          type="button"
          onClick={requestLink}
          disabled={loading || secondsLeft > 0}
          className="mt-6 w-full bg-[#2a4680] hover:bg-blue-950"
        >
          {loading
            ? "Sending..."
            : secondsLeft > 0
            ? `Resend in ${secondsLeft}s`
            : "Resend"}
        </Button>
      </PasswordResetPanel>
    );
  }

  return (
    <PasswordResetPanel
      title="Request a reset link"
      description="Enter your email and we'll send you a link to reset your password."
    >
      <form className="mt-6" onSubmit={handleSubmit}>
        <label htmlFor="email">
          Email <span className="text-red-500">*</span>
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 mb-8 w-full border-2 bg-gray-50 border-gray-300 focus:border-blue-800"
        />
        <Button
          type="submit"
          disabled={loading || !email.trim()}
          className="w-full bg-[#2a4680] hover:bg-blue-950"
        >
          {loading ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </PasswordResetPanel>
  );
};
