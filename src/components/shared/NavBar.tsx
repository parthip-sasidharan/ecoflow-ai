"use client";

import { Leaf } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

interface NavItem {
  label: string;
  href: string;
  active?: boolean;
}

interface NavBarProps {
  items: NavItem[];
}

export default function NavBar({ items }: NavBarProps) {
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-0 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex items-center gap-8 h-14">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Leaf className="w-6 h-6 text-emerald-600" />
          <span className="text-lg font-bold text-[#064E3B] tracking-tight">
            EcoFlow <span className="text-emerald-600">AI</span>
          </span>
        </Link>

        {/* Nav Links */}
        <nav className="flex items-center gap-1 h-full">
          {items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={clsx(
                "px-4 h-full flex items-center text-sm font-semibold transition-colors border-b-2",
                item.active
                  ? "text-[#064E3B] border-[#10B981]"
                  : "text-slate-500 border-transparent hover:text-slate-800 hover:border-slate-300"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
