import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPlayers, getViewer } from "@/lib/data";
import { ClaimPlayerList, CreatePlayerForm } from "@/components/onboarding-forms";

export const metadata: Metadata = { title: "Choose your player" };

export default async function OnboardingPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/onboarding");
  if (viewer.player) redirect("/profile");

  const guests = (await getPlayers()).filter((p) => !p.user_id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center text-parchment">
        <h1 className="font-display text-4xl font-bold tracking-wide">Choose your settler</h1>
        <p className="mt-2 text-parchment/80">You&apos;re logged in. Now link your account to a player.</p>
      </div>

      {guests.length > 0 ? (
        <section className="panel p-6">
          <h2 className="panel-title text-xl">Already been playing?</h2>
          <p className="mt-1 mb-4 text-sm text-ink-soft">
            If someone recorded games with you before you signed up, claim your player to keep that history.
          </p>
          <ClaimPlayerList guests={guests} />
        </section>
      ) : null}

      <section className="panel p-6">
        <h2 className="panel-title mb-4 text-xl">{guests.length ? "…or start fresh" : "Create your player"}</h2>
        <CreatePlayerForm />
      </section>
    </div>
  );
}
