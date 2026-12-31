import Link from "next/link";
import { logout } from "../actions";

export default function Header({ username }: { username: string }) {
  return (
    <header className="header">
      <Link href="/" className="brand">OJT Project List</Link>
      <nav>
        <Link href="/profile" className="user">{username}</Link>
        <form action={logout}>
          <button className="button ghost">Log out</button>
        </form>
      </nav>
    </header>
  );
}
