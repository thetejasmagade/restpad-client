import type { AuthError } from "@supabase/supabase-js";

// For network failures and 502-504 responses, Supabase's own message is a raw
// browser error or "{}".
export const authErrorMessage = (error: AuthError) =>
    error.name === "AuthRetryableFetchError"
        ? "Couldn't reach the server. Please try again."
        : error.message;
