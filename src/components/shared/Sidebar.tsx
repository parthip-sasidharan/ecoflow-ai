"use client";

import { Leaf } from "lucide-react";
import { clsx } from "clsx";

interface SidebarItem {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}

interface SidebarProps {
  items: SidebarItem[];
  bottomContent?: React.ReactNode;
  variant?: "citizen" | "admin";
}

export default function Sidebar({ items, bottomContent, variant = "citizen" }: SidebarProps) {
  return (
    <aside
      className={clsx(
        "w-64 flex flex-col justify-between rounded-r-[2.5rem] shadow-2xl p-6 relative shrink-0 overflow-hidden",
        variant === "citizen" && "glass-warm text-white",
        variant === "admin" && "bg-admin-dark text-white border-r border-white/5"
      )}
    >
      {/* Decorative gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-emerald-800/20 via-transparent to-transparent opacity-60 pointer-events-none" />

      <div className="relative z-10">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-white/10 p-2 rounded-xl border border-white/15">
            <Leaf className="w-6 h-6 text-emerald-400" />
          </div>
          <span className="text-xl font-bold tracking-tight">EcoFlow AI</span>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1.5">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={item.onClick}
              className={clsx(
                "w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left",
                item.active
                  ? "bg-white/15 border border-white/10 text-white shadow-lg"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              )}
            >
              <span className={clsx(item.active && "text-emerald-400")}>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Bottom content (user profile, logout, etc.) */}
      {bottomContent && (
        <div className="relative z-10 border-t border-white/10 pt-4">
          {bottomContent}
        </div>
      )}
    </aside>
  );
}
