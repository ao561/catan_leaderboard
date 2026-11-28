import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getViewer } from "@/lib/data";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? safeNext(sp.next) : undefined;
  if (await getViewer()) redirect(next ?? "/");

  return (
    <AuthShell title="Welcome back, settler" subtitle="Log in to record games and update scores.">
      {sp.error === "confirm" ? (
        <p className="mb-4 rounded-lg border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick-dark">
          That confirmation link didn&apos;t work. It may have expired. Try logging in, or sign up again.
        </p>
      ) : null}
      {sp.error === "reset" ? (
        <p className="mb-4 rounded-lg border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick-dark">
          That reset link has expired or was already used.{" "}
          <Link href="/forgot-password" className="link">
            Request a new one
          </Link>
          .
        </p>
      ) : null}
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
