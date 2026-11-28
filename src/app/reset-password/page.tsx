import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data";
import { AuthShell } from "@/components/auth-shell";
import { NewPasswordForm } from "@/components/password-forms";

export const metadata: Metadata = { title: "Set a new password" };

// Reached from the reset email (via /auth/confirm, which signs the user in)
// or from the profile page's "Change password" button.
export default async function ResetPasswordPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?error=reset");

  return (
    <AuthShell title="Set a new password" subtitle={viewer.email ? `For ${viewer.email}` : "Choose something memorable."}>
      <NewPasswordForm />
    </AuthShell>
  );
}
