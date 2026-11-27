import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions";
import { getViewer } from "@/lib/data";
import { ProfileForm } from "@/components/profile-form";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/profile");
  if (!viewer.player) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section className="panel p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1 className="panel-title text-2xl">Your player</h1>
          <Link href={`/players/${viewer.player.id}`} className="link text-sm">
            View my stats →
          </Link>
        </div>
        <ProfileForm player={viewer.player} />
      </section>

      <section className="panel flex items-center justify-between gap-4 p-6">
        <div>
          <p className="label !mb-0">Signed in as</p>
          <p className="text-ink-soft">{viewer.email}</p>
        </div>
        <form action={logout}>
          <button className="btn btn-secondary">Log out</button>
        </form>
      </section>
    </div>
  );
}
