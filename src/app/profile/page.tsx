import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions";
import { getViewer } from "@/lib/data";
import { ProfileForm } from "@/components/profile-form";
import { Notice } from "@/components/notice";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage(props: PageProps<"/profile">) {
  const sp = await props.searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/profile");
  if (!viewer.player) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {sp.password === "updated" ? (
        <div className="panel-light p-2">
          <Notice tone="success">Password updated.</Notice>
        </div>
      ) : null}
      <section className="panel p-5 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="panel-title text-3xl">Your player</h1>
          <Link href={`/players/${viewer.player.id}`} className="link tap shrink-0 text-sm">
            View my stats →
          </Link>
        </div>
        <ProfileForm player={viewer.player} />
      </section>

      <section className="panel-light flex flex-wrap items-center justify-between gap-4 p-4 sm:p-6">
        <div className="min-w-0">
          <p className="label !mb-0">Signed in as</p>
          <p className="wrap-anywhere text-ink-soft">{viewer.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/reset-password" className="btn btn-secondary">
            Change password
          </Link>
          <form action={logout}>
            <button className="btn btn-secondary">Log out</button>
          </form>
        </div>
      </section>
    </div>
  );
}
