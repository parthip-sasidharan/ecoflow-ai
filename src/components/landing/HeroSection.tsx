"use client";

import { motion } from "framer-motion";
import { Leaf, ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function HeroSection() {
  return (
    <section className="relative hero-gradient text-white rounded-b-[3rem] px-8 pt-10 pb-20 md:pb-28 overflow-hidden shadow-xl">
      {/* Header */}
      <header className="container mx-auto max-w-6xl flex items-center justify-between mb-14 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-500/20 p-2 rounded-xl border border-emerald-500/10">
            <Leaf className="w-6 h-6 text-emerald-400" />
          </div>
          <span className="text-xl font-bold tracking-tight">EcoFlow AI</span>
        </div>
        <Link href="/login">
          <button className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-5 py-2.5 rounded-full text-sm font-semibold tracking-wide transition-all active:scale-95 flex items-center gap-1.5">
            Sign In <ArrowRight className="w-4 h-4" />
          </button>
        </Link>
      </header>

      {/* Hero Content */}
      <div className="container mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
        {/* Left: Copy */}
        <div className="lg:col-span-6 flex flex-col items-start text-left">
          <h1 className="text-4xl md:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] mb-5 max-w-xl">
            A Smarter Way to Manage Municipal Waste
          </h1>
          <p className="text-base md:text-lg text-[#A7F3D0]/80 font-medium mb-8 max-w-lg leading-relaxed">
            Revolutionizing waste management in Kerala with AI-powered solutions for citizens, HKS, and administrators.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-sm font-semibold shadow-inner">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            Powered by Groq &amp; Llama 4 Vision
          </div>
        </div>

        {/* Right: Hero Image */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="w-full max-w-[520px] rounded-2xl shadow-2xl overflow-hidden border-4 border-white/20 flex flex-col relative aspect-[16/10]"
          >
            <Image
              src="/hero-network.png"
              alt="EcoFlow AI Smart Waste Network"
              fill
              className="object-cover object-center"
              priority
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
