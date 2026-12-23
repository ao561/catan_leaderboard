"use client";

import { useState, useTransition } from "react";
import { getClaimToken, mergeGuests } from "@/app/actions";
import type { Player } from "@/lib/types";
import { Notice } from "@/components/notice";

export function GuestTools({ guest, otherGuests }: { guest: Player; otherGuests: Player[] }) {
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState("");
  const [loadingLink, startLink] = useTransition();
  const [merging, startMerge] = useTransition();

  return (
    <div className="space-y-5">
      <div>
        <h3 className="label">Claim link</h3>
        <p className="mb-3 text-sm text-ink-soft">
          Send this to {guest.name}. When they open it and sign up (or log in), this player and all its games become
          theirs. If they already have a player, the two are merged. Only share it with {guest.name}.
        </p>
        {link ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              readOnly
              aria-label="Claim link"
              value={link}
              className="input flex-1 font-mono text-xs"
              onFocus={(e) => e.target.select()}
            />
            <button
              type="button"
              className="btn btn-secondary !py-2 text-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn !py-2 text-sm"
            disabled={loadingLink}
            onClick={() =>
              startLink(async () => {
                setError(null);
                const res = await getClaimToken(guest.id);
                if (res.error || !res.token) setError(res.error ?? "Could not get a link.");
                else setLink(`${window.location.origin}/claim/${res.token}`);
              })
            }
          >
            {loadingLink ? "Fetching…" : "Get claim link"}
          </button>
        )}
      </div>

      {otherGuests.length > 0 ? (
        <div className="border-t border-dashed border-wood/30 pt-5">
          <h3 className="label">Merge into another guest</h3>
          <p className="mb-3 text-sm text-ink-soft">
            Was {guest.name} added twice under different names? Move all of {guest.name}&apos;s games to the other guest
            and remove {guest.name}.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              aria-label="Guest to merge into"
              className="input !w-auto"
            >
              <option value="">Choose a guest…</option>
              {otherGuests.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-danger !py-2 text-sm"
              disabled={!target || merging}
              onClick={() => {
                const t = otherGuests.find((p) => p.id === target);
                if (
                  !t ||
                  !confirm(`Merge ${guest.name} into ${t.name}? ${guest.name} will be removed. This can't be undone.`)
                )
                  return;
                startMerge(async () => {
                  setError(null);
                  const res = await mergeGuests(guest.id, t.id);
                  if (res?.error) setError(res.error);
                });
              }}
            >
              {merging ? "Merging…" : "Merge"}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-soft">
            To merge a guest into someone with an account, send that person the claim link instead.
          </p>
        </div>
      ) : null}

      <Notice>{error}</Notice>
    </div>
  );
}
