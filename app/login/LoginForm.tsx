"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="panel">
      <label>
        Username
        <input name="username" autoComplete="username" autoCapitalize="none" defaultValue={state.username} required autoFocus />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && <p className="notice error" role="alert">{state.error}</p>}
      <button className="button" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
