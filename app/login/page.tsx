import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/");
  return (
    <main className="auth">
      <h1>OJT Project List</h1>
      <p className="muted">Sign in to continue</p>
      <LoginForm />
    </main>
  );
}
