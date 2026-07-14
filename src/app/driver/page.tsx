"use client";

import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  Navigation,
  Clock,
  MapPin,
  CheckCircle,
  RefreshCw,
  QrCode,
  AlertOctagon,
  X,
  Camera,
  BrainCircuit,
  Loader2,
  Truck,
  User,
  MoreHorizontal,
  AlertTriangle,
} from "lucide-react";
import { useState, useEffect } from "react";
import NavBar from "@/components/shared/NavBar";
import StatusBadge from "@/components/shared/StatusBadge";

const MapComponent = dynamic(
  () => import("../../components/MapComponent"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-emerald-50 flex items-center justify-center animate-pulse">
        <p className="text-[#064E3B] font-bold">
          Loading Map Intelligence...
        </p>
      </div>
    ),
  }
);

export default function DriverDashboard() {
  const [pickups, setPickups] = useState<any[]>([]);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [activePickup, setActivePickup] = useState<string | null>(null);

  // AI Strategy States
  const [aiStrategy, setAiStrategy] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const DAILY_TARGET = 450;

  useEffect(() => {
    loadPickups();
    const interval = setInterval(loadPickups, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadPickups = () => {
    const pickupsStr = localStorage.getItem("ecoflow_pickups");
    if (pickupsStr) {
      setPickups(JSON.parse(pickupsStr));
    }
  };

  const markComplete = (id: string) => {
    const updatedPickups = pickups.map((p) =>
      p.id === id ? { ...p, status: "Completed" } : p
    );
    setPickups(updatedPickups);
    localStorage.setItem(
      "ecoflow_pickups",
      JSON.stringify(updatedPickups)
    );
    setShowQRModal(false);
  };

  const pendingPickups = pickups.filter((p) => p.status === "Pending");
  const completedPickups = pickups.filter(
    (p) => p.status === "Completed"
  );

  const generateRoutePlan = async () => {
    if (pendingPickups.length === 0) return;
    setIsGeneratingPlan(true);
    try {
      const response = await fetch("/api/route-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickups: pendingPickups }),
      });
      const data = await response.json();
      setAiStrategy(data.strategy);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const navItems = [
    { label: "Dashboard", href: "/driver", active: false },
    { label: "Routes", href: "/driver", active: true },
    { label: "Analytics", href: "/driver", active: false },
    { label: "Settings", href: "/driver", active: false },
  ];

  // Mock route stops for the Stitch-matching live route list
  const routeStops = [
    ...pendingPickups.map((p, i) => ({
      id: p.id,
      stop: i + completedPickups.length + 1,
      address: `${p.citizenName}, ${p.citizenWard || "Ward"}`,
      status: "pending" as const,
      original: p,
    })),
  ];

  const completedStops = completedPickups.map((p, i) => ({
    id: p.id,
    stop: i + 1,
    address: `${p.citizenName}, ${p.citizenWard || "Ward"}`,
    status: "completed" as const,
    original: p,
  }));

  // Add some in-progress items if there are pending
  const allStops = [
    ...completedStops,
    ...(routeStops.length > 0
      ? [{ ...routeStops[0], status: "in-progress" as const }]
      : []),
    ...routeStops.slice(1),
  ];

  const progressPercent =
    DAILY_TARGET > 0
      ? Math.min(
          Math.round((completedPickups.length / DAILY_TARGET) * 100),
          100
        )
      : 0;

  return (
    <div className="min-h-screen bg-[#F6F5EF] flex flex-col font-sans text-[#0F172A]">
      {/* Top Navigation Bar */}
      <NavBar items={navItems} />

      {/* Map + Overlays Container */}
      <div className="flex-grow relative">
        {/* Full-Width Map Background */}
        <div className="absolute inset-0">
          <MapComponent pickups={pickups} />
        </div>

        {/* ── Top-Left: Daily Target & Pending Cards ── */}
        <div className="absolute top-4 left-4 z-10 w-80 space-y-3">
          {/* Daily Target */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl p-4 shadow-xl border border-slate-100"
          >
            <p className="text-sm font-bold text-slate-800 mb-1.5">
              <span className="text-slate-500">Daily Target:</span>{" "}
              <span className="text-[#064E3B]">{DAILY_TARGET}</span>{" "}
              Households ({progressPercent}%)
            </p>
            <div className="w-full bg-slate-100 rounded-full h-2.5">
              <div
                className="bg-[#10B981] h-2.5 rounded-full transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </motion.div>

          {/* Pending Alert */}
          {pendingPickups.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl p-4 shadow-xl border border-slate-100"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <p className="text-sm font-bold text-slate-800">
                  <span className="text-amber-600">Pending:</span>{" "}
                  {pendingPickups.length} Households (
                  {(
                    (pendingPickups.length / DAILY_TARGET) *
                    100
                  ).toFixed(1)}
                  %)
                </p>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
                <div
                  className="bg-amber-400 h-1.5 rounded-full transition-all"
                  style={{
                    width: `${(pendingPickups.length / DAILY_TARGET) * 100}%`,
                  }}
                />
              </div>
            </motion.div>
          )}

          {/* Live Route List */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-4 shadow-xl border border-slate-100 max-h-[400px] overflow-hidden flex flex-col"
          >
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-base font-bold text-[#0F172A]">
                Live Route
              </h3>
              <MoreHorizontal className="w-5 h-5 text-slate-400" />
            </div>

            <div className="space-y-3 overflow-y-auto custom-scrollbar pr-1 flex-grow">
              {allStops.length === 0 && (
                <p className="text-slate-400 text-sm italic text-center py-4">
                  No stops yet.
                </p>
              )}
              {completedStops.map((stop) => (
                <div key={stop.id} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#10B981] flex items-center justify-center shrink-0 text-white text-xs font-bold">
                    {stop.stop}
                  </div>
                  <div className="flex-grow flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700 leading-tight">
                        Stop {stop.stop}: {stop.address}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <StatusBadge
                        status="completed"
                        className="text-[9px] py-0.5"
                      />
                      <MoreHorizontal className="w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                </div>
              ))}

              {routeStops.length > 0 && (
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center shrink-0 text-white text-xs font-bold">
                    {completedStops.length + 1}
                  </div>
                  <div className="flex-grow flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700 leading-tight">
                        Stop {completedStops.length + 1}:{" "}
                        {routeStops[0].address}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <StatusBadge
                        status="in-progress"
                        className="text-[9px] py-0.5"
                      />
                      <MoreHorizontal className="w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                </div>
              )}

              {routeStops.slice(1).map((stop, idx) => (
                <div key={stop.id} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-white border-2 border-amber-400 flex items-center justify-center shrink-0 text-amber-600 text-xs font-bold">
                    {completedStops.length + 2 + idx}
                  </div>
                  <div className="flex-grow flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700 leading-tight">
                        Stop {completedStops.length + 2 + idx}:{" "}
                        {stop.address}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <StatusBadge
                        status="pending"
                        className="text-[9px] py-0.5"
                      />
                      <MoreHorizontal className="w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Top-Right: Vehicle & Member Info ── */}
        <div className="absolute top-4 right-4 z-10 flex gap-3">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl p-4 shadow-xl border border-slate-100 flex items-center gap-3"
          >
            <div className="bg-emerald-50 p-2.5 rounded-xl">
              <Truck className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Vehicle:</p>
              <p className="text-sm font-bold text-[#064E3B]">
                KL-01-AB-1234
              </p>
              <p className="text-xs text-slate-500">(Electric Van)</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-4 shadow-xl border border-slate-100 flex items-center gap-3"
          >
            <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center border border-slate-300">
              <User className="w-6 h-6 text-slate-500" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Member:</p>
              <p className="text-sm font-bold text-[#064E3B]">Priya K.,</p>
              <p className="text-xs text-slate-500">Zone 3 Leader</p>
            </div>
          </motion.div>
        </div>

        {/* ── Bottom-Left: QR Scan & Report Issue ── */}
        <div className="absolute bottom-4 left-4 z-10 flex gap-3">
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => {
              if (pendingPickups.length > 0) {
                setActivePickup(pendingPickups[0].id);
                setShowQRModal(true);
              }
            }}
            className="bg-[#E6F4EA] hover:bg-emerald-100 rounded-2xl p-5 shadow-xl border border-emerald-200 flex flex-col items-center gap-2 transition-all active:scale-95 w-36"
          >
            <QrCode className="w-8 h-8 text-[#064E3B]" />
            <span className="text-sm font-bold text-[#064E3B]">
              QR Scan
            </span>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onClick={() => setShowIssueModal(true)}
            className="bg-white hover:bg-slate-50 rounded-2xl p-5 shadow-xl border border-slate-200 flex flex-col items-center gap-2 transition-all active:scale-95 w-36"
          >
            <AlertTriangle className="w-8 h-8 text-amber-600" />
            <span className="text-sm font-bold text-slate-800">
              Report Issue
            </span>
          </motion.button>
        </div>

        {/* ── Bottom-Right: AI Route Strategy ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="absolute bottom-4 right-4 z-10 w-80 bg-white rounded-2xl p-5 shadow-xl border border-slate-100"
        >
          <h3 className="text-base font-bold text-[#0F172A] mb-3">
            AI Route Strategy
          </h3>

          {isGeneratingPlan ? (
            <div className="flex items-center gap-2 py-2">
              <Loader2 className="animate-spin text-emerald-600" size={18} />
              <p className="text-sm text-emerald-700 font-medium animate-pulse">
                Analyzing route...
              </p>
            </div>
          ) : aiStrategy ? (
            <p className="text-sm text-slate-600 leading-relaxed mb-3">
              &ldquo;{aiStrategy}&rdquo;
            </p>
          ) : (
            <>
              <button
                onClick={generateRoutePlan}
                disabled={pendingPickups.length === 0}
                className="w-full btn-gradient text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all hover:opacity-90 disabled:opacity-50 mb-3"
              >
                <BrainCircuit className="w-4 h-4" />
                Generate Plan
              </button>
            </>
          )}

          <p className="text-xs text-slate-500">
            AI-Optimized Route: Save 20% time, 15% fuel
          </p>
        </motion.div>
      </div>

      {/* ── QR Code Scanner Modal ── */}
      <AnimatePresence>
        {showQRModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative"
            >
              <button
                onClick={() => setShowQRModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
              <h3 className="text-xl font-bold text-slate-800 mb-2">
                Scan QR Code
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                Scan the code on the waste bag to verify pickup.
              </p>
              <div className="bg-slate-100 h-48 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center mb-6 relative overflow-hidden">
                <Camera className="text-slate-400 mb-2" size={32} />
                <p className="text-slate-400 text-sm font-medium">
                  Camera Active
                </p>
                <div className="absolute top-0 left-0 w-full h-1 bg-emerald-400 opacity-50 animate-[scan_2s_ease-in-out_infinite]" />
              </div>
              <button
                onClick={() =>
                  activePickup && markComplete(activePickup)
                }
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg transition-colors"
              >
                Simulate Successful Scan
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Report Issue Modal ── */}
      <AnimatePresence>
        {showIssueModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative"
            >
              <button
                onClick={() => setShowIssueModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
              <h3 className="text-xl font-bold text-red-600 mb-2 flex items-center gap-2">
                <AlertOctagon size={20} /> Report Issue
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                Select the issue you encountered at this location.
              </p>
              <div className="space-y-2 mb-6">
                {[
                  "House Locked",
                  "Improper Segregation",
                  "Hazardous Material Found",
                  "Other",
                ].map((issue) => (
                  <label
                    key={issue}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="issue"
                      className="text-red-500 focus:ring-red-500"
                    />
                    <span className="text-slate-700 font-medium text-sm">
                      {issue}
                    </span>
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

      {/* Scanner keyframe animation */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes scan {
          0% { top: 0; }
          50% { top: 100%; }
          100% { top: 0; }
        }
      `,
        }}
      />
    </div>
  );
}
