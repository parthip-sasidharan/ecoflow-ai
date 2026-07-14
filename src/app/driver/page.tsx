"use client";

import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { Navigation, Clock, MapPin, CheckCircle, AlertCircle, RefreshCw, QrCode, AlertOctagon, X, Camera, BrainCircuit, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

// Dynamically import MapComponent to disable SSR (Leaflet requires window object)
const MapComponent = dynamic(() => import("../../components/MapComponent"), {
  ssr: false,
  loading: () => (
    <div className="h-[500px] w-full rounded-2xl bg-eco-green/10 flex items-center justify-center animate-pulse">
      <p className="text-eco-dark-green font-bold">Loading Map Intelligence...</p>
    </div>
  ),
});

export default function DriverDashboard() {
  const [pickups, setPickups] = useState<any[]>([]);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [activePickup, setActivePickup] = useState<string | null>(null);
  
  // AI Strategy States
  const [aiStrategy, setAiStrategy] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  
  // Daily Target Demo Constant
  const DAILY_TARGET = 15;

  useEffect(() => {
    loadPickups();
    const interval = setInterval(loadPickups, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadPickups = () => {
    const pickupsStr = localStorage.getItem('ecoflow_pickups');
    if (pickupsStr) {
      setPickups(JSON.parse(pickupsStr));
    }
  };

  const markComplete = (id: string) => {
    const updatedPickups = pickups.map(p => 
      p.id === id ? { ...p, status: 'Completed' } : p
    );
    setPickups(updatedPickups);
    localStorage.setItem('ecoflow_pickups', JSON.stringify(updatedPickups));
    setShowQRModal(false); // Close QR modal if open
  };

  const pendingPickups = pickups.filter(p => p.status === 'Pending');
  const completedPickups = pickups.filter(p => p.status === 'Completed');

  const generateRoutePlan = async () => {
    if (pendingPickups.length === 0) return;
    
    setIsGeneratingPlan(true);
    try {
      const response = await fetch('/api/route-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickups: pendingPickups })
      });
      const data = await response.json();
      setAiStrategy(data.strategy);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  return (
    <div className="min-h-screen bg-eco-bg py-12 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-4xl font-extrabold text-eco-dark-green tracking-tight">Haritha Karma Sena</h1>
            <p className="mt-2 text-lg text-eco-dark-green/70">
              Live Optimized Route Tracking
            </p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-eco-dark-green/60 uppercase tracking-wider">Active Vehicle</p>
            <p className="text-xl font-bold text-eco-green">KL-01-HK-2026</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Map Column */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass p-2 rounded-3xl"
            >
              <MapComponent pickups={pickups} />
            </motion.div>
          </div>

          {/* Sidebar / Stats */}
          <div className="space-y-6 flex flex-col">
            {/* Quick Stats & Target */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="grid grid-cols-2 gap-4 shrink-0"
            >
              <div className="glass p-5 rounded-2xl flex flex-col items-center justify-center text-center relative overflow-hidden">
                <div 
                  className="absolute bottom-0 left-0 right-0 bg-emerald-100 -z-10 transition-all duration-1000" 
                  style={{ height: `${Math.min((completedPickups.length / DAILY_TARGET) * 100, 100)}%` }}
                />
                <CheckCircle className="text-emerald-500 mb-2" size={24} />
                <p className="text-3xl font-extrabold text-eco-dark-green">{completedPickups.length}<span className="text-sm text-eco-dark-green/50">/{DAILY_TARGET}</span></p>
                <p className="text-xs text-eco-dark-green/60 uppercase tracking-wide font-bold mt-1">Daily Target</p>
              </div>
              <div className="glass p-5 rounded-2xl flex flex-col items-center justify-center text-center">
                <MapPin className="text-amber-500 mb-2" size={24} />
                <p className="text-3xl font-extrabold text-eco-dark-green">{pendingPickups.length}</p>
                <p className="text-xs text-eco-dark-green/60 uppercase tracking-wide font-bold mt-1">Pending</p>
              </div>
            </motion.div>

            {/* AI Route Strategy Card */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 }}
              className="glass p-5 rounded-2xl border border-emerald-200/50 relative overflow-hidden"
            >
              <div className="absolute top-[-10px] right-[-10px] w-24 h-24 bg-emerald-300/30 blur-2xl rounded-full" />
              
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-md font-bold text-eco-dark-green flex items-center gap-2">
                  <BrainCircuit className="text-emerald-600" size={18} />
                  AI Route Strategy
                </h3>
                {pendingPickups.length > 0 && !aiStrategy && !isGeneratingPlan && (
                  <button 
                    onClick={generateRoutePlan}
                    className="text-xs bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-full hover:bg-emerald-700 shadow-md transition-all active:scale-95"
                  >
                    Generate Plan
                  </button>
                )}
              </div>

              {isGeneratingPlan ? (
                <div className="flex flex-col items-center justify-center py-4 text-emerald-700">
                  <Loader2 className="animate-spin mb-2" size={24} />
                  <p className="text-xs font-bold animate-pulse">Llama 3 is analyzing the route...</p>
                </div>
              ) : aiStrategy ? (
                <div className="bg-white/60 p-4 rounded-xl border border-white/50 shadow-sm relative">
                  <p className="text-sm text-slate-700 font-medium leading-relaxed italic">"{aiStrategy}"</p>
                  <button 
                    onClick={() => setAiStrategy(null)}
                    className="absolute top-2 right-2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : pendingPickups.length === 0 ? (
                 <p className="text-sm text-slate-500 italic">No pending pickups to plan.</p>
              ) : (
                <p className="text-sm text-slate-500 italic">Click generate to let AI plan your optimal collection strategy based on waste types.</p>
              )}
            </motion.div>

            {/* Route List */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass p-6 rounded-3xl flex-grow overflow-hidden flex flex-col"
            >
              <div className="flex justify-between items-center mb-4 shrink-0">
                <h3 className="text-lg font-bold text-eco-dark-green flex items-center">
                  <Navigation size={20} className="mr-2 text-eco-green" />
                  Live Route
                </h3>
                <RefreshCw size={16} className="text-slate-400 animate-spin-slow" />
              </div>
              
              <div className="space-y-4 relative overflow-y-auto custom-scrollbar flex-grow pr-2">
                {/* Connecting Line */}
                <div className="absolute left-4 top-5 bottom-5 w-0.5 bg-eco-green/30 -z-10"></div>
                
                {pickups.length === 0 && (
                  <p className="text-slate-500 text-sm italic text-center mt-10">No pickups requested yet.</p>
                )}

                {/* Render Pending First, then Completed */}
                {pendingPickups.map((pickup, index) => (
                  <div key={pickup.id} className="flex items-start group">
                    <div className="w-8 h-8 rounded-full bg-white border-2 border-amber-400 flex items-center justify-center shrink-0 shadow-md">
                      <span className="text-xs font-bold text-amber-600">{index + 1}</span>
                    </div>
                    <div className="ml-4 flex-grow bg-white/40 p-3 rounded-xl border border-white/60 shadow-sm">
                      <p className="font-bold text-slate-800 flex items-center gap-2">
                        {pickup.citizenName} 
                        <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{pickup.citizenWard || "Ward Unassigned"}</span>
                      </p>
                      <p className="text-sm text-slate-600">{pickup.category} • {pickup.binColor}</p>
                      <p className="text-xs text-slate-400 mb-3">{new Date(pickup.timestamp).toLocaleTimeString()}</p>
                      
                      <div className="flex gap-2 flex-wrap">
                        <button 
                          onClick={() => { setActivePickup(pickup.id); setShowQRModal(true); }}
                          className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold px-3 py-2 rounded-lg transition-colors flex items-center gap-1 flex-1 justify-center"
                        >
                          <QrCode size={14} /> Scan QR
                        </button>
                        <button 
                          onClick={() => { setActivePickup(pickup.id); setShowIssueModal(true); }}
                          className="bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-2 rounded-lg transition-colors flex items-center gap-1"
                        >
                          <AlertOctagon size={14} /> Report
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {completedPickups.map((pickup) => (
                  <div key={pickup.id} className="flex items-start opacity-50">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow-md">
                      <CheckCircle size={16} />
                    </div>
                    <div className="ml-4">
                      <h3 className="font-bold text-slate-800">{pickup.citizenName}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin size={12} /> {pickup.citizenWard || "Ward Unassigned"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* QR Code Scanner Mock Modal */}
      <AnimatePresence>
        {showQRModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative"
            >
              <button onClick={() => setShowQRModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20}/></button>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Scan QR Code</h3>
              <p className="text-sm text-slate-500 mb-6">Scan the code on the waste bag to verify pickup.</p>
              
              <div className="bg-slate-100 h-48 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center mb-6 relative overflow-hidden group">
                <Camera className="text-slate-400 mb-2" size={32} />
                <p className="text-slate-400 text-sm font-medium">Camera Active</p>
                {/* Fake scanning animation */}
                <div className="absolute top-0 left-0 w-full h-1 bg-emerald-400 opacity-50 animate-[scan_2s_ease-in-out_infinite]" />
              </div>

              <button 
                onClick={() => activePickup && markComplete(activePickup)}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg transition-colors"
              >
                Simulate Successful Scan
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Issue Mock Modal */}
      <AnimatePresence>
        {showIssueModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative"
            >
              <button onClick={() => setShowIssueModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20}/></button>
              <h3 className="text-xl font-bold text-red-600 mb-2 flex items-center gap-2"><AlertOctagon size={20}/> Report Issue</h3>
              <p className="text-sm text-slate-500 mb-4">Select the issue you encountered at this location.</p>
              
              <div className="space-y-2 mb-6">
                {['House Locked', 'Improper Segregation', 'Hazardous Material Found', 'Other'].map(issue => (
                  <label key={issue} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <input type="radio" name="issue" className="text-red-500 focus:ring-red-500" />
                    <span className="text-slate-700 font-medium text-sm">{issue}</span>
                  </label>
                ))}
              </div>

              <button 
                onClick={() => setShowIssueModal(false)}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl shadow-lg transition-colors"
              >
                Submit Report
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Add a global style for the scanner animation */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scan {
          0% { top: 0; }
          50% { top: 100%; }
          100% { top: 0; }
        }
      `}} />
    </div>
  );
}
