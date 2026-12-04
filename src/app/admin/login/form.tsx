"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  const msg = state?.error ?? notice;
  return (
    <form action={action} className="grid gap-4">
      <div>
        <label htmlFor="email" className="block text-sm font-semibold text-ink">Email</label>
        <input id="email" name="email" type="email" required autoComplete="username" className="mt-1 block min-h-11 w-full rounded-lg border border-line px-3" />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-semibold text-ink">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="mt-1 block min-h-11 w-full rounded-lg border border-line px-3" />
      </div>
      {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
      <button disabled={pending} className="min-h-11 rounded-lg bg-navy font-semibold text-white disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
