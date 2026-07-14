"use client";

import HeroSection from "@/components/landing/HeroSection";
import StatsSection from "@/components/landing/StatsSection";
import RoleCards from "@/components/landing/RoleCards";
import Footer from "@/components/landing/Footer";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#F6F5EF] flex flex-col font-sans text-[#0F172A] selection:bg-[#A7F3D0]">
      <HeroSection />
      <StatsSection />
      <RoleCards />
      <Footer />
    </main>
  );
}
