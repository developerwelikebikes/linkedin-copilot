"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const STEPS = [
  { href: "/talk", n: 1, label: "Talk" },
  { href: "/radar", n: 2, label: "Shift Radar" },
  { href: "/profile", n: 3, label: "Profile Fix" },
  { href: "/post", n: 4, label: "Post" },
  { href: "/icebreaker", n: 5, label: "Icebreaker" },
  { href: "/host", n: 6, label: "Event" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-10 border-b border-edge bg-bg/95">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-8">
        <Link href="/" className="whitespace-nowrap text-lg font-extrabold">
          LinkedIn <span className="text-teal">Copilot</span>
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto" aria-label="Steps">
          {STEPS.map((s) => {
            const on = path === s.href || (s.href === "/host" && path.startsWith("/e/"));
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 flex-none items-center gap-2 rounded-full px-3 text-sm font-bold ${on ? "bg-ink text-bg" : "text-mute hover:text-ink"}`}
              >
                <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${on ? "bg-bg text-ink" : "bg-edge"}`}>{s.n}</span>
                {s.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
