"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { clientId, createSession, destroySession, requireUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { getProjects } from "@/lib/github";
import { clearAttempts, DEFAULT_PASSWORD, getUser, saveUser, setOverride, takeAttempt } from "@/lib/store";
import { safeUrl } from "@/lib/url";

export type FormState = { error?: string; success?: string; username?: string };

const UNAVAILABLE = "Something went wrong on our side. Please try again shortly.";
const TOO_MANY = "Too many attempts. Wait 15 minutes and try again.";

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const username = field(form, "username").trim();
  const password = field(form, "password");
  if (!username || !password) return { error: "Enter your username and password.", username };

  try {
    const client = await clientId();
    if (!(await takeAttempt(client))) return { error: TOO_MANY, username };

    const user = await getUser();
    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk || username.toLowerCase() !== user.username.toLowerCase()) {
      return { error: "Wrong username or password.", username };
    }
    await clearAttempts(client);
    await createSession(user);
  } catch (error) {
    console.error("login failed", error);
    return { error: UNAVAILABLE, username };
  }
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const username = field(form, "username").trim();
  const current = field(form, "currentPassword");
  const next = field(form, "newPassword");
  const confirm = field(form, "confirmPassword");
  const fail = (error: string): FormState => ({ error, username });

  if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) {
    return fail("Username must be 3–32 characters: letters, numbers, dot, dash or underscore.");
  }
  if (!current) return fail("Enter your current password.");
  if (user.mustChangePassword && !next) return fail("Choose a new password to continue.");
  if (next) {
    if (next.length < 6) return fail("New password must be at least 6 characters.");
    // bcrypt ignores everything past 72 bytes.
    if (Buffer.byteLength(next) > 72) return fail("New password is too long.");
    if (next !== confirm) return fail("New passwords don't match.");
    if (next === DEFAULT_PASSWORD) return fail("Pick something other than the default password.");
  } else if (username === user.username) {
    return fail("Nothing to change.");
  }

  const wasForced = user.mustChangePassword;
  try {
    const client = await clientId();
    if (!(await takeAttempt(client))) return fail(TOO_MANY);
    if (!(await bcrypt.compare(current, user.passwordHash))) return fail("Current password is wrong.");
    await clearAttempts(client);

    const updated = {
      username,
      passwordHash: next ? await bcrypt.hash(next, 10) : user.passwordHash,
      version: user.version + 1,
      mustChangePassword: next ? false : user.mustChangePassword,
    };
    await saveUser(updated);
    await createSession(updated); // keeps this device signed in, signs out the rest
  } catch (error) {
    console.error("profile update failed", error);
    return fail(UNAVAILABLE);
  }
  if (wasForced) redirect("/");
  return { success: "Profile saved.", username };
}

export async function saveProject(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.mustChangePassword) redirect("/profile");

  const id = Number(field(form, "id"));
  const reset = field(form, "intent") === "reset";
  const name = field(form, "name").trim();
  const rawUrl = field(form, "url").trim();
  const url = safeUrl(rawUrl);

  if (!reset && name.length > 60) return { error: "Name must be 60 characters or fewer." };
  if (!reset && rawUrl && (!url || rawUrl.length > 300)) return { error: "Enter a valid http or https URL." };

  try {
    const project = (await getProjects()).find((p) => p.id === id);
    if (!project) return { error: "That project no longer exists." };

    // Only store what differs from GitHub, so untouched fields keep following it.
    const value = {
      ...(name && name !== project.name && { name }),
      ...(url && url !== project.liveUrl && { url }),
    };
    await setOverride(id, !reset && Object.keys(value).length ? value : null);
  } catch (error) {
    console.error("project update failed", error);
    return { error: UNAVAILABLE };
  }
  revalidatePath("/");
  return { success: "Saved." };
}
