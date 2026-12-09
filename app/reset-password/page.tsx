import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: { token_hash?: string | string[] };
}) {
  const tokenHash = searchParams.token_hash;

  return (
    <AuthSplitLayout>
      <ResetPasswordForm
        tokenHash={typeof tokenHash === "string" ? tokenHash : ""}
      />
    </AuthSplitLayout>
  );
}
