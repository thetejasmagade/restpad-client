import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { RequestResetLinkForm } from "@/components/auth/RequestResetLinkForm";

export default function ForgotPasswordPage() {
  return (
    <AuthSplitLayout>
      <RequestResetLinkForm />
    </AuthSplitLayout>
  );
}
