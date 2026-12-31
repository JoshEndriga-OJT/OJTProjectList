import Link from "next/link";
import { logout } from "../actions";
import NavLinks from "./NavLinks";

export default function Header() {
  return (
    <header className="header">
      <Link href="/" className="brand">OJT Project List</Link>
      <nav>
        <NavLinks />
        <form action={logout}>
          <button className="button ghost">Log out</button>
        </form>
      </nav>
    </header>
  );
}
