import { requireUser } from "@/lib/auth";
import Header from "../components/Header";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <>
      <Header username={user.username} />
      <main className="auth">
        <h1>Profile</h1>
        {user.mustChangePassword && (
          <p className="notice">You&apos;re using the default password. Change it to continue.</p>
        )}
        <ProfileForm username={user.username} mustChange={user.mustChangePassword} />
      </main>
    </>
  );
}
