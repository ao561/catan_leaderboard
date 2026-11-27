import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage() {
  if (await getViewer()) redirect("/");
  return (
    <AuthShell title="Join the island" subtitle="Create an account, then pick (or claim) your player.">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
