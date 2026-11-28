"use client";

import { useActionState } from "react";
import { requestPasswordReset, updatePassword } from "@/app/actions";

function Notice({ error, message }: { error?: string; message?: string }) {
  if (error)
    return <p className="rounded-lg border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick-dark">{error}</p>;
  if (message)
    return <p className="rounded-lg border border-forest/40 bg-forest/10 px-3 py-2 text-sm text-forest">{message}</p>;
  return null;
}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <Notice {...state} />
      <button className="btn w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePassword, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="password">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="input"
        />
        <p className="mt-1 text-xs text-ink-soft">At least 8 characters.</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">
          Confirm new password
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="input"
        />
      </div>
      <Notice {...state} />
      <button className="btn w-full" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
