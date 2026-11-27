"use client";

import { useState, useTransition } from "react";
import { deleteGame } from "@/app/actions";

export function DeleteGameButton({ gameId }: { gameId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn btn-danger"
        disabled={pending}
        onClick={() => {
          if (!confirm("Delete this game? This can't be undone.")) return;
          startTransition(async () => {
            const res = await deleteGame(gameId);
            if (res?.error) setError(res.error);
          });
        }}
      >
        {pending ? "Deleting…" : "Delete game"}
      </button>
      {error ? <span className="text-sm text-brick-dark">{error}</span> : null}
    </div>
  );
}
