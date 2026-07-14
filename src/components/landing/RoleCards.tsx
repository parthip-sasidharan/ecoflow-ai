"use client";

import { motion } from "framer-motion";
import Link from "next/link";

const roles = [
  {
    title: "Citizens",
    description: "Track schedules, report issues, and manage household waste easily.",
    href: "/login?role=citizen",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="14" r="6" stroke="#047857" strokeWidth="2.5" fill="none" />
        <path d="M8 38c0-6.627 5.373-12 12-12s12 5.373 12 12" stroke="#047857" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <rect x="30" y="26" width="10" height="14" rx="2" stroke="#047857" strokeWidth="2" fill="none" />
        <path d="M33 26v-3a2 2 0 0 1 4 0v3" stroke="#047857" strokeWidth="2" fill="none" />
        <line x1="30" y1="32" x2="40" y2="32" stroke="#047857" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    title: "HKS (Haritha Karma Sena)",
    description: "Optimize routes, manage collections, and access real-time data for efficiency.",
    href: "/login?role=driver",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M24 6 C18 12, 8 14, 10 24 C12 34, 22 38, 24 42 C26 38, 36 34, 38 24 C40 14, 30 12, 24 6Z" stroke="#047857" strokeWidth="2.5" fill="none" />
        <path d="M18 22 L22 26 L30 18" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 30 Q20 28, 24 32 Q28 28, 34 30" stroke="#047857" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Admins",
    description: "Comprehensive analytics, resource allocation, and city-wide oversight tools.",
    href: "/login?role=admin",
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="10" width="28" height="28" rx="4" stroke="#047857" strokeWidth="2.5" fill="none" />
        <rect x="14" y="14" width="8" height="8" rx="1.5" stroke="#047857" strokeWidth="2" fill="none" />
        <rect x="26" y="14" width="8" height="8" rx="1.5" stroke="#047857" strokeWidth="2" fill="none" />
        <rect x="14" y="26" width="8" height="8" rx="1.5" stroke="#047857" strokeWidth="2" fill="none" />
        <circle cx="30" cy="30" r="4" stroke="#10B981" strokeWidth="2" fill="none" />
        <path d="M33 33 L36 36" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function RoleCards() {
  return (
    <section className="container mx-auto max-w-6xl px-8 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {roles.map((role, i) => (
          <motion.div
            key={role.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.1 }}
          >
            <Link href={role.href} className="group block h-full">
              <div className="bg-white rounded-3xl p-8 border border-slate-200/60 shadow-lg hover:shadow-xl hover:border-emerald-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex flex-col h-full">
                <div className="mb-6">
                  {role.icon}
                </div>
                <h3 className="text-xl font-bold text-[#0F172A] mb-2 group-hover:text-[#047857] transition-colors">
                  {role.title}
                </h3>
                <p className="text-sm text-[#64748B] font-medium leading-relaxed">
                  {role.description}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
