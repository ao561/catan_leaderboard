import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getViewer } from "@/lib/data";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage(props: PageProps<"/signup">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? safeNext(sp.next) : undefined;
  if (await getViewer()) redirect(next ?? "/");
  return (
    <AuthShell title="Create an account" subtitle="You'll set up your player next.">
      <AuthForm mode="signup" next={next} />
    </AuthShell>
  );
}
