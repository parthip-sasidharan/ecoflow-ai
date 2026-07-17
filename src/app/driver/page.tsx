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
  Table,
} from "lucide-react";
import { useState, useEffect } from "react";
import NavBar from "@/components/shared/NavBar";
import StatusBadge from "@/components/shared/StatusBadge";
import { useRouter } from "next/navigation";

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
  const [showRouteTableModal, setShowRouteTableModal] = useState(false);
  const [activePickup, setActivePickup] = useState<string | null>(null);
  const [selectedIssueCitizen, setSelectedIssueCitizen] = useState<string>("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const router = useRouter();

  // AI Strategy States
  const [aiStrategy, setAiStrategy] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState("Routes");

  // Ward Filter State
  const [selectedWard, setSelectedWard] = useState<string>("All");

  const DAILY_TARGET = 450;

  const PANCHAYAT_WARDS = [
    { id: "1", name: "Market Area" },
    { id: "2", name: "Temple Road" },
    { id: "3", name: "Hospital Junction" },
    { id: "4", name: "School Ward" },
    { id: "5", name: "River Side" },
  ];

  useEffect(() => {
    setHasMounted(true);
    loadPickups();
    const userStr = localStorage.getItem("ecoflow_session_driver");
    if (userStr) {
      let parsedUser = JSON.parse(userStr);
      
      // Fetch latest assigned ward from users DB
      const allUsersStr = localStorage.getItem("ecoflow_users");
      if (allUsersStr) {
        const allUsers = JSON.parse(allUsersStr);
        const latestUser = allUsers.find((u: any) => u.email === parsedUser.email && u.role === "driver");
        if (latestUser) {
          parsedUser = latestUser;
          localStorage.setItem("ecoflow_session_driver", JSON.stringify(latestUser));
        }
      }
      
      setCurrentUser(parsedUser);
      if (parsedUser.ward || parsedUser.assignedWard) {
        setSelectedWard(parsedUser.ward || parsedUser.assignedWard);
      }
    }

    const interval = setInterval(loadPickups, 3000);
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "ecoflow_pickups") {
        loadPickups();
      }
    };
    window.addEventListener("storage", handleStorageChange);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorageChange);
    };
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

  const uniqueWardsSet = new Set<string>();
  const wardOptions: { value: string; label: string }[] = [];

  PANCHAYAT_WARDS.forEach(w => {
    const val = `Ward ${w.id}`;
    wardOptions.push({ value: val, label: `Ward ${w.id} - ${w.name}` });
    uniqueWardsSet.add(val);
    uniqueWardsSet.add(w.name);
  });

  pickups.forEach((p) => {
    const val = p.citizenWard || "Unknown";
    const wNum = p.wardNumber || p.citizenWardId || "";
    const computedVal = wNum ? `Ward ${wNum}` : val;
    if (!uniqueWardsSet.has(computedVal)) {
      uniqueWardsSet.add(computedVal);
      const label = wNum && !val.toLowerCase().includes("ward") ? `Ward ${wNum} - ${val}` : val;
      wardOptions.push({ value: computedVal, label });
    }
  });

  if (selectedWard !== "All" && !uniqueWardsSet.has(selectedWard)) {
    wardOptions.push({ value: selectedWard, label: selectedWard });
  }
  
  const filteredPickups = selectedWard === "All" 
    ? pickups 
    : pickups.filter(p => {
        const pWard = p.citizenWard || "Unknown";
        const pNum = p.wardNumber || p.citizenWardId;
        const mappedName = PANCHAYAT_WARDS.find(w => `Ward ${w.id}` === selectedWard)?.name;
        
        if (pWard === selectedWard) return true;
        if (mappedName && pWard === mappedName) return true;
        if (`Ward ${pNum}` === selectedWard) return true;
        if (pNum === selectedWard) return true;
        return false;
      });

  const pendingPickups = filteredPickups.filter((p) => p.status === "Pending");
  const completedPickups = filteredPickups.filter(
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

      if (data.orderedIds && Array.isArray(data.orderedIds)) {
        const newPickups = [...pickups];
        const completed = newPickups.filter((p) => p.status === "Completed");
        const pending = newPickups.filter((p) => p.status === "Pending");
        
        pending.sort((a, b) => {
          const indexA = data.orderedIds.indexOf(a.id);
          const indexB = data.orderedIds.indexOf(b.id);
          const weightA = indexA === -1 ? 9999 : indexA;
          const weightB = indexB === -1 ? 9999 : indexB;
          return weightA - weightB;
        });

        const updatedPickups = [...completed, ...pending];
        setPickups(updatedPickups);
        localStorage.setItem("ecoflow_pickups", JSON.stringify(updatedPickups));
        setShowRouteTableModal(true);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const navItems = [
    { label: "Dashboard", active: activeTab === "Dashboard", onClick: () => setActiveTab("Dashboard") },
    { label: "Routes", active: activeTab === "Routes", onClick: () => setActiveTab("Routes") },
    { label: "Analytics", active: activeTab === "Analytics", onClick: () => setActiveTab("Analytics") },
    { label: "Settings", active: activeTab === "Settings", onClick: () => setActiveTab("Settings") },
  ];

  const handleLogout = () => {
    localStorage.removeItem("ecoflow_session_driver");
    router.push("/login?role=driver");
  };

  // Mock route stops for the Stitch-matching live route list
  const routeStops = [
    ...pendingPickups.map((p, i) => ({
      id: p.id,
      stop: i + completedPickups.length + 1,
      address: `${p.citizenName}`,
      details: `Ward: ${p.wardNumber} - ${p.citizenWard || "Unknown"}, House: ${p.houseNumber || "N/A"}, ${p.address || "N/A"}`,
      searchQuery: `${p.houseNumber ? p.houseNumber + ',' : ''} ${p.address || ''}, ${p.citizenWard || ''}`,
      status: "pending" as const,
      original: p,
    })),
  ];

  const completedStops = completedPickups.map((p, i) => ({
    id: p.id,
    stop: i + 1,
    address: `${p.citizenName}`,
    details: `Ward: ${p.wardNumber} - ${p.citizenWard || "Unknown"}, House: ${p.houseNumber || "N/A"}, ${p.address || "N/A"}`,
    searchQuery: `${p.houseNumber ? p.houseNumber + ',' : ''} ${p.address || ''}, ${p.citizenWard || ''}`,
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
      <NavBar items={navItems} onLogout={handleLogout} />

      {/* Map + Overlays Container */}
      {activeTab === "Routes" ? (
        <div className="flex-grow relative">
          {/* Full-Width Map Background */}
          <div className="absolute inset-0">
            <MapComponent pickups={filteredPickups} showRoutePath={!!aiStrategy} />
          </div>

          {/* ── Top-Center: Ward Filter ── */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-full px-5 py-2.5 shadow-xl border border-slate-100 flex items-center gap-3"
            >
              <MapPin className="w-5 h-5 text-[#064E3B]" />
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                className="bg-transparent border-none text-sm font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="All">All Wards</option>
                {wardOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </motion.div>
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
                        <p className="text-sm font-bold text-slate-700 leading-tight">
                          Stop {stop.stop}: {stop.address}
                        </p>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.searchQuery)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-600 hover:underline mt-0.5 block leading-tight"
                        >
                          {stop.details}
                        </a>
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
                        <p className="text-sm font-bold text-slate-700 leading-tight">
                          Stop {completedStops.length + 1}:{" "}
                          {routeStops[0].address}
                        </p>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(routeStops[0].searchQuery)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-600 hover:underline mt-0.5 block leading-tight"
                        >
                          {routeStops[0].details}
                        </a>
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
                        <p className="text-sm font-bold text-slate-700 leading-tight">
                          Stop {completedStops.length + 2 + idx}:{" "}
                          {stop.address}
                        </p>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.searchQuery)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-600 hover:underline mt-0.5 block leading-tight"
                        >
                          {stop.details}
                        </a>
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
                <p className="text-sm font-bold text-[#064E3B]">
                  {currentUser?.name || "Driver"}
                </p>
                <div className="flex flex-col gap-1 mt-0.5">
                  <p className="text-xs text-slate-500 leading-none">
                    {currentUser?.email || "Haritha Karma Sena"}
                  </p>
                  <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200 w-max mt-0.5 shadow-sm flex items-center gap-1">
                    <MapPin size={10} />
                    Assigned: {currentUser?.ward || currentUser?.assignedWard || "All Wards"}
                  </span>
                </div>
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
              <div>
                <p className="text-sm text-slate-600 leading-relaxed mb-3">
                  &ldquo;{aiStrategy}&rdquo;
                </p>
                <button
                  onClick={() => setShowRouteTableModal(true)}
                  className="w-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold py-2 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all mb-3 border border-emerald-200"
                >
                  <Table className="w-4 h-4" />
                  View Route Table
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={generateRoutePlan}
                  disabled={hasMounted && pendingPickups.length === 0}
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
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center p-8">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-12 max-w-lg w-full text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6 text-emerald-600">
              {activeTab === "Dashboard" && <Navigation size={40} />}
              {activeTab === "Analytics" && <BrainCircuit size={40} />}
              {activeTab === "Settings" && <CheckCircle size={40} />}
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              {activeTab}
            </h2>
            <p className="text-slate-500 text-center">
              This module is currently under development. You will be able to access {activeTab.toLowerCase()} features here soon.
            </p>
          </div>
        </div>
      )}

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
                Select the household and the issue you encountered.
              </p>
              
              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select Citizen / Household
                </label>
                <select 
                  value={selectedIssueCitizen}
                  onChange={(e) => setSelectedIssueCitizen(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl focus:ring-red-500 focus:border-red-500 block p-3 outline-none transition-all"
                >
                  <option value="" disabled>-- Select Household --</option>
                  {pendingPickups.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.citizenName} - House {p.houseNumber || ''}, {p.address || ''}
                    </option>
                  ))}
                </select>
                {selectedIssueCitizen && (
                  <div className="mt-2 p-2.5 bg-red-50 rounded-lg border border-red-100 flex items-start gap-2">
                    <MapPin size={14} className="text-red-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-red-700 font-medium leading-tight">
                      {(() => {
                        const p = pendingPickups.find(p => p.id === selectedIssueCitizen);
                        return p ? `House ${p.houseNumber || ''}, ${p.address || ''}` : "Address not provided";
                      })()}
                    </p>
                  </div>
                )}
              </div>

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

      {/* ── AI Route Strategy Table Modal ── */}
      <AnimatePresence>
        {showRouteTableModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4 md:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white rounded-3xl p-0 max-w-5xl w-full shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 flex justify-between items-center text-white">
                <div>
                  <h3 className="text-2xl font-bold flex items-center gap-3">
                    <BrainCircuit className="w-7 h-7 text-emerald-200" />
                    AI-Optimized Route Plan
                  </h3>
                  <p className="text-emerald-100 text-sm mt-1 opacity-90">
                    Calculated for maximum efficiency and safety prioritization.
                  </p>
                </div>
                <button
                  onClick={() => setShowRouteTableModal(false)}
                  className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors backdrop-blur-md"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Table Container */}
              <div className="overflow-x-auto flex-grow bg-slate-50/50 p-6 overflow-y-auto custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-white shadow-sm rounded-xl">
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider rounded-l-xl border-b border-slate-100">
                        Stop
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                        Citizen Name
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                        Ward Info
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                        Address
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider rounded-r-xl border-b border-slate-100">
                        Waste Type
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/50">
                    {routeStops.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-400 font-medium">
                          No pending pickups to display.
                        </td>
                      </tr>
                    )}
                    {routeStops.map((stop, idx) => (
                      <motion.tr 
                        key={stop.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="hover:bg-white transition-colors group"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center font-bold text-sm shadow-sm">
                            {completedPickups.length + 1 + idx}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center">
                              <User className="w-4 h-4 text-slate-500" />
                            </div>
                            <span className="font-bold text-slate-800">{stop.original.citizenName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-700 text-sm">Ward {stop.original.wardNumber}</span>
                            <span className="text-xs text-slate-500">{stop.original.citizenWard || "Unknown Ward"}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col max-w-[200px]">
                            <span className="text-sm text-slate-800 font-medium truncate">{stop.original.address || "N/A"}</span>
                            <span className="text-xs text-slate-500">House: {stop.original.houseNumber || "N/A"}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                            stop.original.category?.toLowerCase().includes('hazard') || stop.original.category?.toLowerCase().includes('e-waste')
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : stop.original.category?.toLowerCase().includes('plastic')
                              ? 'bg-blue-100 text-blue-700 border border-blue-200'
                              : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}>
                            {stop.original.category || "General"}
                          </span>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="bg-white p-5 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setShowRouteTableModal(false)}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-6 rounded-xl transition-colors shadow-md"
                >
                  Start Route
                </button>
              </div>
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
