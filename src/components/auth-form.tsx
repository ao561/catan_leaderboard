"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/app/actions";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, formAction, pending] = useActionState(mode === "login" ? login : signup, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "signup" ? 8 : undefined}
          required
          className="input"
        />
        {mode === "signup" ? (
          <p className="mt-1 text-xs text-ink-soft">At least 8 characters.</p>
        ) : (
          <p className="mt-1 text-right text-xs">
            <Link href="/forgot-password" className="link">
              Forgot password?
            </Link>
          </p>
        )}
      </div>

      {state?.error ? (
        <p className="rounded-lg border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick-dark">
          {state.error}
        </p>
      ) : null}
      {state?.message ? (
        <p className="rounded-lg border border-forest/40 bg-forest/10 px-3 py-2 text-sm text-forest">
          {state.message}
        </p>
      ) : null}

      <button type="submit" className="btn w-full" disabled={pending}>
        {pending ? "Rolling the dice…" : mode === "login" ? "Log in" : "Create account"}
      </button>

      <p className="text-center text-sm text-ink-soft">
        {mode === "login" ? (
          <>
            New to the island?{" "}
            <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already settled?{" "}
            <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
