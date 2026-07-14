"use client";

import { motion } from "framer-motion";
import { ArrowRight, Leaf, Recycle, Map, ShieldCheck, CheckCircle2, ChevronRight, Menu } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function HomePage() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <main className="relative min-h-screen bg-emerald-50 selection:bg-emerald-200">
      
      {/* Navigation Bar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white/80 backdrop-blur-md shadow-sm py-3' : 'bg-transparent py-5'}`}>
        <div className="container mx-auto px-6 md:px-12 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-emerald-600 p-1.5 rounded-lg group-hover:bg-emerald-500 transition-colors">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">EcoFlow AI</span>
          </Link>

          {/* Center Links (Desktop) */}
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">How it Works</a>
            <a href="#about" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">About Us</a>
          </div>

          {/* Right: Auth Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <Link href="/login" className="text-sm font-semibold text-slate-700 hover:text-emerald-600 transition-colors">
              Sign In
            </Link>
            <Link href="/login" className="text-sm font-semibold bg-emerald-600 text-white px-5 py-2.5 rounded-full hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all active:scale-95">
              Sign Up
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button className="md:hidden text-slate-600">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-b from-emerald-100 to-transparent blur-3xl opacity-60 pointer-events-none" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob pointer-events-none" />
        <div className="absolute top-40 right-20 w-72 h-72 bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000 pointer-events-none" />

        <div className="container mx-auto px-6 md:px-12 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100/80 text-emerald-800 text-sm font-semibold mb-8 border border-emerald-200 backdrop-blur-sm shadow-sm">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
              </span>
              Powered by Groq & Llama 4 Vision
            </div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6 max-w-4xl mx-auto leading-tight">
              A Smarter Way to Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">Municipal Waste</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Connecting Citizens, Haritha Karma Sena, and Panchayat Officials through AI, real-time tracking, and automated route optimization.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/login">
                <button className="w-full sm:w-auto px-8 py-4 bg-emerald-600 text-white font-bold rounded-full text-lg hover:bg-emerald-700 shadow-xl shadow-emerald-200 transition-all flex items-center justify-center gap-2 group">
                  Get Started for Free
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </Link>
              <Link href="#features">
                <button className="w-full sm:w-auto px-8 py-4 bg-white text-slate-700 font-bold rounded-full text-lg hover:bg-slate-50 border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2">
                  Explore Features
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white relative">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Empowering the Entire Ecosystem</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">One unified platform that brings everyone together to keep our environment clean and sustainable.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Citizen Feature */}
            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-emerald-50/50 rounded-3xl p-8 border border-emerald-100 hover:shadow-xl hover:shadow-emerald-100/50 transition-all"
            >
              <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6">
                <Leaf className="w-7 h-7 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">For Citizens</h3>
              <p className="text-slate-600 mb-6 leading-relaxed">
                Take a photo of your waste, and our AI instantly tells you how to segregate it. Request pickups and track Haritha Karma Sena schedules easily.
              </p>
              <ul className="space-y-2 mb-8">
                {['AI Waste Analyzer', 'Pickup Tracking', 'Complaint Portal'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/login" className="inline-flex items-center gap-1 text-emerald-600 font-bold hover:gap-2 transition-all">
                Access Portal <ChevronRight className="w-4 h-4" />
              </Link>
            </motion.div>

            {/* HKS Feature */}
            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-teal-50/50 rounded-3xl p-8 border border-teal-100 hover:shadow-xl hover:shadow-teal-100/50 transition-all"
            >
              <div className="w-14 h-14 bg-teal-100 rounded-2xl flex items-center justify-center mb-6">
                <Map className="w-7 h-7 text-teal-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">For Haritha Karma Sena</h3>
              <p className="text-slate-600 mb-6 leading-relaxed">
                Save time and fuel. Get AI-optimized daily routes to homes that have scheduled pickups, and update collection status instantly.
              </p>
              <ul className="space-y-2 mb-8">
                {['AI Route Optimization', 'Google Maps Integration', 'Digital Ledger'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-teal-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/login" className="inline-flex items-center gap-1 text-teal-600 font-bold hover:gap-2 transition-all">
                Open Driver App <ChevronRight className="w-4 h-4" />
              </Link>
            </motion.div>

            {/* Admin Feature */}
            <motion.div 
              whileHover={{ y: -5 }}
              className="bg-slate-50 rounded-3xl p-8 border border-slate-200 hover:shadow-xl hover:shadow-slate-200/50 transition-all"
            >
              <div className="w-14 h-14 bg-slate-200 rounded-2xl flex items-center justify-center mb-6">
                <ShieldCheck className="w-7 h-7 text-slate-700" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">For Panchayat Admins</h3>
              <p className="text-slate-600 mb-6 leading-relaxed">
                A bird's-eye view of the entire ward. Monitor waste collection trends, track HKS performance, and resolve citizen complaints fast.
              </p>
              <ul className="space-y-2 mb-8">
                {['Live Dashboard', 'Trend Analytics', 'Issue Resolution'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-slate-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/login" className="inline-flex items-center gap-1 text-slate-700 font-bold hover:gap-2 transition-all">
                View Dashboard <ChevronRight className="w-4 h-4" />
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="container mx-auto px-6 md:px-12 flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <Leaf className="w-6 h-6 text-emerald-500" />
            <span className="text-xl font-bold text-white tracking-tight">EcoFlow AI</span>
          </div>
          <div className="text-sm">
            &copy; {new Date().getFullYear()} EcoFlow AI. All rights reserved.
          </div>
        </div>
      </footer>

    </main>
  );
}
