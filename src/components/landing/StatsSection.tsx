"use client";

import { motion } from "framer-motion";

const stats = [
  { value: "80%", label: "Collection", sublabel: "Rate" },
  { value: "5000+", label: "Pickups", sublabel: "" },
];

export default function StatsSection() {
  return (
    <section className="container mx-auto max-w-5xl px-6 py-12 relative z-20">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-12 sm:gap-20">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.value}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.15 }}
            className="flex items-baseline gap-3"
          >
            <span className="text-6xl md:text-7xl font-extrabold text-[#0F172A] tracking-tight leading-none">
              {stat.value}
            </span>
            <div className="flex flex-col">
              <span className="text-xl md:text-2xl font-bold text-[#0F172A]">
                {stat.label}
              </span>
              {stat.sublabel && (
                <span className="text-xl md:text-2xl font-bold text-[#0F172A]">
                  {stat.sublabel}
                </span>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
