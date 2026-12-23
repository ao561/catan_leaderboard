import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data";
import { safeNext } from "@/lib/safe-next";
import { CreatePlayerForm } from "@/components/onboarding-forms";

export const metadata: Metadata = { title: "Choose your player" };

export default async function OnboardingPage(props: PageProps<"/onboarding">) {
  const sp = await props.searchParams;
  const next = safeNext(sp.next);
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/onboarding${next !== "/" ? `?next=${next}` : ""}`)}`);
  if (viewer.player) redirect(next !== "/" ? next : "/profile");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center text-parchment">
        <h1 className="page-title">Choose your settler</h1>
        <p className="mt-2 text-parchment/85">You&apos;re logged in. Now set up the player you&apos;ll appear as.</p>
      </div>

      <section className="panel-light p-4 sm:p-6">
        <h2 className="section-title">Already been playing?</h2>
        <p className="mt-1 text-sm text-ink-soft">
          If a friend recorded games with you before you signed up, ask them for your <b>claim link</b>. It&apos;s on
          your guest player&apos;s page. Opening it links that player, and all its games, to your account.
        </p>
      </section>

      <section className="panel p-5 sm:p-8">
        <h2 className="section-title mb-4">Start fresh</h2>
        <CreatePlayerForm next={next} />
      </section>
    </div>
  );
}
