"use client";

import { useActionState } from "react";
import { updateProfile } from "../actions";

export default function ProfileForm({ username, mustChange }: { username: string; mustChange: boolean }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  return (
    <form action={action} className="panel">
      <label>
        Username
        <input name="username" autoComplete="username" autoCapitalize="none" defaultValue={state.username ?? username} minLength={3} maxLength={32} pattern="[A-Za-z0-9._\-]+" required />
      </label>
      <label>
        Current password
        <input name="currentPassword" type="password" autoComplete="current-password" required />
      </label>
      <label>
        New password {!mustChange && <span className="muted">(leave blank to keep)</span>}
        <input name="newPassword" type="password" autoComplete="new-password" minLength={6} required={mustChange} />
      </label>
      <label>
        Confirm new password
        <input name="confirmPassword" type="password" autoComplete="new-password" required={mustChange} />
      </label>
      {state.error && <p className="notice error" role="alert">{state.error}</p>}
      {state.success && <p className="notice success" role="status">{state.success}</p>}
      <button className="button" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
