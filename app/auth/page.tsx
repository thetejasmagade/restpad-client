import { AuthForm } from "@/components/auth/Form";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";

export default function AuthPage() {
  return (
    <AuthSplitLayout>
      <AuthForm />
    </AuthSplitLayout>
  );
}
