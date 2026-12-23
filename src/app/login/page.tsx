import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getViewer } from "@/lib/data";
import { safeNext } from "@/lib/safe-next";
import { Notice } from "@/components/notice";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? safeNext(sp.next) : undefined;
  if (await getViewer()) redirect(next ?? "/");

  return (
    <AuthShell title="Welcome back, settler" subtitle="Log in to record games and update scores.">
      {sp.error === "confirm" ? (
        <Notice className="mb-4">
          That confirmation link didn&apos;t work. It may have expired. Try logging in, or sign up again.
        </Notice>
      ) : null}
      {sp.error === "reset" ? (
        <Notice className="mb-4">
          That reset link has expired or was already used.{" "}
          <Link href="/forgot-password" className="link">
            Request a new one
          </Link>
          .
        </Notice>
      ) : null}
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
