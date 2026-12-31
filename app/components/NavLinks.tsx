"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/profile", label: "Profile" },
];

export default function NavLinks() {
  const path = usePathname();
  return LINKS.map(({ href, label }) => (
    <Link key={href} href={href} className="button ghost" aria-current={path === href ? "page" : undefined}>
      {label}
    </Link>
  ));
}
