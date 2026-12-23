"use client";

import { useState, useTransition } from "react";
import { claimWithToken } from "@/app/actions";
import { Notice } from "@/components/notice";

export function ClaimButton({ token, label }: { token: string; label: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        className="btn"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await claimWithToken(token);
            if (res?.error) setError(res.error);
          })
        }
      >
        {pending ? "Claiming…" : label}
      </button>
      <Notice>{error}</Notice>
    </div>
  );
}
