"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, GitCompareArrows, BookOpen, FolderOpen, Sparkles } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: Sparkles },
  { href: "/scenarios", label: "Saved", icon: FolderOpen },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/how-we-decide", label: "How we decide", icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-slate-900">
              CloudWise
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              ABES Cloud Cost Advisor
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
