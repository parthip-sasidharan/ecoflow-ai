"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Info,
  Loader2,
  Clock,
  LogOut,
  User as UserIcon,
  Bell,
  LayoutDashboard,
  Send,
  HelpCircle,
  FileText,
  Settings,
  ShieldAlert,
  Calendar,
} from "lucide-react";
import { useRouter } from "next/navigation";
import NavBar from "@/components/shared/NavBar";
import Sidebar from "@/components/shared/Sidebar";
import StatusBadge from "@/components/shared/StatusBadge";

export default function CitizenDashboard() {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPickupRequested, setIsPickupRequested] = useState(false);
  const [myPickups, setMyPickups] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [ecoCoins, setEcoCoins] = useState<number>(0);

  // Complaint States
  const [complaintText, setComplaintText] = useState("");
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState(false);
  const [complaintResult, setComplaintResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState("Dashboard");

  useEffect(() => {
    const sessionStr = localStorage.getItem("ecoflow_session_citizen");
    if (sessionStr) {
      const user = JSON.parse(sessionStr);
      setCurrentUser(user);
    } else {
      setCurrentUser({
        name: "Demo Citizen",
        email: "demo@citizen.com",
        ward: "School Ward",
        wardId: "4",
        houseNumber: "TC 14/452",
        address: "Kowdiar Avenue, Trivandrum",
      });
    }
    
    // Load EcoCoins
    const coins = localStorage.getItem("ecoflow_ecocoins");
    if (coins) setEcoCoins(parseInt(coins));

    loadPickups();
    const interval = setInterval(loadPickups, 3000);
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "ecoflow_pickups" || e.key === "ecoflow_complaints") {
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
      const allPickups = JSON.parse(pickupsStr);
      const userStr = localStorage.getItem("ecoflow_session_citizen");
      const user = userStr ? JSON.parse(userStr) : null;
      let filtered = allPickups;
      if (user && user.email) {
        filtered = allPickups.filter((p: any) => p.email === user.email);
      }
      setMyPickups(filtered.slice(0, 4));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result as string);
      setResult(null);
      setError(null);
      setIsPickupRequested(false);
    };
    reader.readAsDataURL(file);
  };

  const analyzeWaste = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const response = await fetch("/api/analyze-waste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: image }),
      });
      if (!response.ok) throw new Error("Failed to analyze image");
      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearImage = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setIsPickupRequested(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const requestPickup = () => {
    if (!result || isPickupRequested) return;
    const lat = 8.526 + (Math.random() - 0.5) * 0.03;
    const lng = 76.942 + (Math.random() - 0.5) * 0.03;
    const newPickup = {
      id: Date.now().toString(),
      citizenName: currentUser?.name || "Citizen",
      email: currentUser?.email || "Unknown",
      citizenWardId: currentUser?.wardId || "Unknown",
      citizenWard: currentUser?.ward || "Unknown",
      wardNumber: currentUser?.wardNumber || "Unknown",
      houseNumber: currentUser?.houseNumber && currentUser?.houseNumber !== "Unknown" ? currentUser?.houseNumber : `TC ${Math.floor(Math.random() * 100)}/${Math.floor(Math.random() * 900) + 100}`,
      address: currentUser?.address && currentUser?.address !== "Unknown" ? currentUser?.address : "Kowdiar Avenue, Trivandrum",
      category: result.category,
      binColor: result.binColor,
      status: "Pending",
      timestamp: new Date().toISOString(),
      pos: [lat, lng],
    };
    const existingStr = localStorage.getItem("ecoflow_pickups");
    const existing = existingStr ? JSON.parse(existingStr) : [];
    localStorage.setItem(
      "ecoflow_pickups",
      JSON.stringify([newPickup, ...existing])
    );
    setIsPickupRequested(true);
    
    // Award EcoCoins
    const newCoins = ecoCoins + 10;
    setEcoCoins(newCoins);
    localStorage.setItem("ecoflow_ecocoins", newCoins.toString());
    
    loadPickups();
  };

  const submitComplaint = async () => {
    if (!complaintText.trim()) return;
    setIsSubmittingComplaint(true);
    setComplaintResult(null);
    try {
      const response = await fetch("/api/complaint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          complaint: complaintText,
          citizenName: currentUser?.name,
          citizenWardId: currentUser?.wardId,
          citizenWard: currentUser?.ward,
        }),
      });
      const data = await response.json();
      if (data.result) {
        setComplaintResult(data.result);
        const newComplaint = {
          id: Date.now().toString(),
          citizenName: currentUser?.name || "Citizen",
          citizenWardId: currentUser?.wardId || "Unknown",
          citizenWard: currentUser?.ward || "Unknown",
          originalText: complaintText,
          ...data.result,
          timestamp: new Date().toISOString(),
        };
        const existingStr = localStorage.getItem("ecoflow_complaints");
        const existing = existingStr ? JSON.parse(existingStr) : [];
        localStorage.setItem(
          "ecoflow_complaints",
          JSON.stringify([newComplaint, ...existing])
        );
        setComplaintText("");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmittingComplaint(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ecoflow_session_citizen");
    router.push("/login?role=citizen");
  };

  // Sidebar items
  const sidebarItems = [
    {
      icon: <LayoutDashboard className="w-5 h-5" />,
      label: "Dashboard",
      active: activeTab === "Dashboard",
      onClick: () => setActiveTab("Dashboard")
    },
    {
      icon: <Calendar className="w-5 h-5" />,
      label: "My Pickups",
      active: activeTab === "My Pickups",
      onClick: () => setActiveTab("My Pickups")
    },
    {
      icon: <UploadCloud className="w-5 h-5" />,
      label: "AI Upload",
      active: activeTab === "AI Upload",
      onClick: () => setActiveTab("AI Upload")
    },
    {
      icon: <FileText className="w-5 h-5" />,
      label: "Reports",
      active: activeTab === "Reports",
      onClick: () => setActiveTab("Reports")
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: "Settings",
      active: activeTab === "Settings",
      onClick: () => setActiveTab("Settings")
    },
    {
      icon: <HelpCircle className="w-5 h-5" />,
      label: "Help",
      active: activeTab === "Help",
      onClick: () => setActiveTab("Help")
    },
  ];

  const navItems = [
    { label: "Community", href: "/citizen", active: false },
  ];

  const sidebarBottom = (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center border border-white/20">
          <UserIcon className="text-emerald-300 w-5 h-5" />
        </div>
        <div className="truncate">
          <p className="font-bold text-sm truncate">
            {currentUser?.name || "Demo Citizen"}
          </p>
          <p className="text-[10px] text-emerald-200/50 truncate">
            Ward: {currentUser?.ward || "School Ward"}
          </p>
        </div>
      </div>
      <button
        onClick={handleLogout}
        className="w-full bg-red-500/10 hover:bg-red-500 text-red-200 hover:text-white border border-red-500/25 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
      >
        <LogOut size={14} /> Logout
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5EF] flex font-sans text-[#0F172A]">
      {/* Sidebar */}
      <Sidebar
        items={sidebarItems}
        bottomContent={sidebarBottom}
        variant="citizen"
      />

      {/* Main Content Area */}
      <main className="flex-grow flex flex-col p-8 md:p-10 overflow-y-auto">
        {/* Top Header Row */}
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">
              Upload Waste for Classification
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {/* EcoCoins Display */}
            <div className="bg-emerald-100/50 border border-emerald-200 px-3 py-1.5 rounded-full flex items-center gap-2 shadow-sm">
              <span className="text-emerald-600 font-bold">🪙 {ecoCoins}</span>
              <span className="text-emerald-800 text-xs font-semibold">EcoCoins</span>
            </div>
            
            <button className="bg-white border border-slate-200 p-2.5 rounded-full text-slate-500 hover:text-[#047857] shadow-sm transition-all hover:scale-105">
              <Bell className="w-5 h-5" />
            </button>
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center border border-slate-300 shadow-sm">
              <UserIcon className="w-5 h-5 text-slate-500" />
            </div>
          </div>
        </header>

        {/* Content Grid */}
        {["Dashboard", "AI Upload", "My Pickups", "Reports"].includes(activeTab) ? (
          <>
            {/* Collection Notification Banner */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-8 flex items-start gap-4 shadow-sm"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-emerald-800">Upcoming Waste Collection Alert!</h3>
                <p className="text-emerald-700 text-sm mt-1 leading-relaxed">
                  <strong>Haritha Karma Sena</strong> will be collecting waste in your area this weekend (Saturday or Sunday depending on your ward). Please ensure your segregated waste is kept ready outside before 8:00 AM.
                </p>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Upload Panel — Full Width */}
              {(activeTab === "Dashboard" || activeTab === "AI Upload") && (
                <div className="lg:col-span-12 bg-white rounded-3xl p-6 border border-slate-100 shadow-lg flex flex-col">
                  {/* Upload Area */}
                {!image ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#10B981]/40 hover:border-[#10B981] bg-[#F6F5EF]/30 hover:bg-[#F6F5EF]/60 rounded-2xl py-12 flex flex-col items-center justify-center text-center cursor-pointer transition-all h-48 group"
                  >
                    <div className="bg-[#E6F4EA] border border-[#10B981]/15 p-4 rounded-full group-hover:scale-110 transition-transform mb-3">
                      <UploadCloud className="text-[#047857] w-8 h-8" />
                    </div>
                    <p className="font-bold text-slate-800 text-sm">
                      Drag &amp; Drop Waste Image or Click to Browse
                    </p>
                    <p className="text-xs text-slate-400 font-medium mt-1">
                      Supported: JPEG, PNG
                    </p>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden h-48 border border-slate-200 shadow-inner flex items-center justify-center bg-slate-900">
                    <img
                      src={image}
                      alt="Uploaded waste preview"
                      className="h-full object-contain"
                    />
                    <button
                      onClick={clearImage}
                      className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 text-white p-2.5 rounded-full shadow-lg transition-all active:scale-95"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}

                {/* Run Analysis Button */}
                {image && !result && (
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={analyzeWaste}
                      disabled={isAnalyzing}
                      className="bg-[#10B981] hover:bg-emerald-600 text-white font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-emerald-500/10 flex items-center gap-2 transition-all disabled:opacity-50 text-sm"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="animate-spin w-4 h-4" /> Analyzing Image...
                        </>
                      ) : (
                        "Analyze Waste Product"
                      )}
                    </button>
                  </div>
                )}

                {image && result && result.category !== "Not Waste" && (
                  <div className="mt-4 flex flex-col">
                    <button
                      onClick={requestPickup}
                      disabled={isPickupRequested}
                      className="w-full mt-4 bg-[#047857] hover:bg-[#065f46] text-white py-3.5 rounded-2xl font-bold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isPickupRequested ? (
                        <>
                          <CheckCircle2 className="w-5 h-5" /> Request Submitted
                        </>
                      ) : (
                        "Request Collection"
                      )}
                    </button>
                    <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] p-2 mt-3 rounded-lg flex items-center justify-center gap-1.5 font-semibold text-center">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                      Please submit requests only on your designated collection days (Sat/Sun).
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* Bottom Left: AI Intelligence */}
              {(activeTab === "Dashboard" || activeTab === "AI Upload") && (
              <div className={`${activeTab === "Dashboard" ? "lg:col-span-7" : "lg:col-span-12"} bg-white rounded-3xl p-6 border border-slate-100 shadow-lg flex flex-col h-[380px] justify-between`}>
                <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">
                  AI Intelligence
                </h2>

                {isAnalyzing && (
                  <div className="flex-grow flex flex-col items-center justify-center py-10">
                    <div className="relative w-20 h-20 mb-4">
                      <div className="absolute inset-0 border-4 border-emerald-100 rounded-full" />
                      <div className="absolute inset-0 border-4 border-[#10B981] rounded-full border-t-transparent animate-spin" />
                    </div>
                    <p className="font-bold text-slate-700 animate-pulse text-sm">
                      Running Neural Network...
                    </p>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">
                      Checking segregation quality
                    </p>
                  </div>
                )}

                {!result && !isAnalyzing && (
                  <div className="flex-grow flex flex-col items-center justify-center py-12 text-slate-400">
                    <Info
                      size={40}
                      className="mb-2 opacity-40 text-emerald-600"
                    />
                    <p className="text-sm font-semibold text-slate-500">
                      No waste uploaded yet
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Upload a photo to see the classification analysis
                    </p>
                  </div>
                )}

                {result && !isAnalyzing && (
                  <div className="flex-grow grid grid-cols-12 gap-6 items-center">
                    <div className="col-span-5 h-44 rounded-2xl overflow-hidden border border-slate-100 relative bg-slate-50 flex items-center justify-center">
                      <img
                        src={image || ""}
                        alt="Waste core"
                        className="h-full object-cover"
                      />
                    </div>
                    <div className="col-span-7 space-y-4">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Classification:
                        </span>
                        <strong className="text-base font-extrabold text-[#064E3B]">
                          {result.category}
                        </strong>
                        <span className="ml-2 text-xs font-bold text-[#10B981]">
                          {result.confidence}% Confidence
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Type:
                        </span>
                        <strong className="text-sm font-bold text-slate-700">
                          {result.category === "Plastic Waste"
                            ? "PET Bottle"
                            : "Standard " + result.category}
                        </strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-5 h-5 rounded-full border border-slate-200"
                          style={{
                            backgroundColor: result.binColor
                              ?.toLowerCase()
                              .includes("blue")
                              ? "#3B82F6"
                              : result.binColor?.toLowerCase().includes("green")
                              ? "#10B981"
                              : result.binColor?.toLowerCase().includes("red")
                              ? "#EF4444"
                              : result.binColor?.toLowerCase().includes("yellow")
                              ? "#F59E0B"
                              : "#1E293B",
                          }}
                        />
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                            Recommended Disposal:
                          </span>
                          <strong className="text-sm font-extrabold text-slate-800">
                            {result.binColor}
                          </strong>
                        </div>
                      </div>
                      {result.warning && (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex gap-2 font-semibold">
                          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                          <p>{result.warning}</p>
                        </div>
                      )}
                      {result.category !== "Not Waste" && (
                        <button
                          onClick={requestPickup}
                          disabled={isPickupRequested}
                          className={`w-full py-3 px-4 rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 ${
                            isPickupRequested
                              ? "bg-emerald-100 border border-emerald-200 text-emerald-800 cursor-not-allowed shadow-none"
                              : "bg-[#064E3B] text-white hover:bg-[#047857]"
                          }`}
                        >
                          {isPickupRequested ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />{" "}
                              Request Submitted
                            </>
                          ) : (
                            "Request Collection"
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* Bottom Right Stack */}
              {(activeTab === "Dashboard" || activeTab === "My Pickups" || activeTab === "Reports") && (
              <div className={`${activeTab === "Dashboard" ? "lg:col-span-5 h-[380px] space-y-6 flex flex-col justify-between" : "lg:col-span-12 space-y-6"}`}>
                {/* My Recent Pickups */}
                {(activeTab === "Dashboard" || activeTab === "My Pickups") && (
                <div className={`bg-white rounded-3xl p-5 border border-slate-100 shadow-lg flex-grow overflow-hidden flex flex-col justify-between ${activeTab === "My Pickups" ? "h-[60vh]" : ""}`}>
                  <h2 className="text-sm font-bold text-slate-800 border-b border-slate-50 pb-2 mb-3">
                    My Recent Pickups
                  </h2>
                  <div className="space-y-3 flex-grow overflow-y-auto pr-1 custom-scrollbar">
                    {myPickups.length === 0 ? (
                      <p className="text-slate-400 text-xs italic text-center py-6 font-medium">
                        No pickup history found.
                      </p>
                    ) : (
                      myPickups.map((p, idx) => (
                        <div
                          key={p.id || idx}
                          className="flex justify-between items-center bg-[#F6F5EF]/40 p-2.5 rounded-xl border border-slate-100"
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-2.5 h-2.5 rounded-full ${
                                p.status === "Pending"
                                  ? "bg-amber-400"
                                  : "bg-emerald-400"
                              }`}
                            />
                            <div>
                              <span className="text-xs text-slate-500 font-medium">
                                {new Date(p.timestamp).toLocaleDateString()} at{" "}
                                {new Date(p.timestamp).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}{" "}
                                -
                              </span>
                            </div>
                          </div>
                          <StatusBadge
                            status={
                              p.status === "Pending" ? "pending" : "completed"
                            }
                            label={
                              p.status === "Pending"
                                ? `${p.category} (Pending)`
                                : `${p.category} (Collected)`
                            }
                            className="text-[9px]"
                          />
                        </div>
                      ))
                    )}
                  </div>
                </div>
                )}

                {/* Report an Issue */}
                {(activeTab === "Dashboard" || activeTab === "Reports") && (
                <div className={`bg-white rounded-3xl p-5 border border-slate-100 shadow-lg flex flex-col justify-between ${activeTab === "Reports" ? "h-[60vh]" : "h-44"}`}>
                  <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-500" /> Report an
                    Issue
                  </h2>
                  {isSubmittingComplaint ? (
                    <div className="flex-grow flex items-center justify-center">
                      <Loader2 className="animate-spin text-[#10B981] w-5 h-5" />
                      <span className="text-xs font-bold text-slate-500 ml-2">
                        Submitting to Panchayat...
                      </span>
                    </div>
                  ) : complaintResult ? (
                    <div className="flex-grow bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-emerald-800 text-[11px] flex flex-col justify-between">
                      <div className="flex justify-between">
                        <span>
                          <strong>Department:</strong>{" "}
                          {complaintResult.department}
                        </span>
                        <span className="font-bold text-rose-600">
                          Priority: {complaintResult.priority}
                        </span>
                      </div>
                      <button
                        onClick={() => setComplaintResult(null)}
                        className="text-emerald-700 font-extrabold hover:underline text-right mt-1"
                      >
                        Report another issue
                      </button>
                    </div>
                  ) : (
                    <div className="flex-grow flex items-center gap-2 border border-slate-100 bg-[#F6F5EF]/60 p-2.5 rounded-2xl">
                      <input
                        type="text"
                        value={complaintText}
                        onChange={(e) => setComplaintText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && submitComplaint()}
                        placeholder="Type your issue or attach photo..."
                        className="flex-grow bg-transparent border-none outline-none text-xs font-medium text-slate-700 placeholder:text-slate-400"
                      />
                      <button
                        onClick={submitComplaint}
                        disabled={!complaintText.trim()}
                        className="bg-[#10B981] text-white p-2 rounded-xl hover:bg-emerald-600 transition-colors disabled:opacity-40"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  )}
                </div>
                )}
              </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-[60vh] bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6 text-emerald-600">
              {activeTab === "Dashboard" && <LayoutDashboard size={40} />}
              {activeTab === "My Pickups" && <Calendar size={40} />}
              {activeTab === "Reports" && <FileText size={40} />}
              {activeTab === "Settings" && <Settings size={40} />}
              {activeTab === "Help" && <HelpCircle size={40} />}
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">
              {activeTab}
            </h2>
            <p className="text-slate-500 max-w-md text-center">
              This module is currently under development. You will be able to access {activeTab.toLowerCase()} features here soon.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
