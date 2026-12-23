import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/password-forms";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Lost your password?" subtitle="We'll email you a link to set a new one.">
      <ForgotPasswordForm />
      <p className="mt-4 text-center text-sm text-ink-soft">
        Remembered it?{" "}
        <Link href="/login" className="link tap">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
