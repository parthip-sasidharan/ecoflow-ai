"use client";

import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Users,
  Trash2,
  AlertOctagon,
  Loader2,
  BrainCircuit,
  Activity,
  CheckCircle,
  Clock,
  Map,
  User,
  UploadCloud,
  FileText,
  BarChart3,
  Cpu,
  Settings,
  Layers,
} from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import Sidebar from "@/components/shared/Sidebar";
import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

// Mock complaints for the triage table removed in favor of real records

export default function AdminDashboard() {
  const [pickups, setPickups] = useState<any[]>([]);
  const [citizensCount, setCitizensCount] = useState(0);
  const [driversList, setDriversList] = useState<any[]>([]);
  const [allComplaints, setAllComplaints] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // RAG States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [knowledgeBase, setKnowledgeBase] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  // Navigation State
  const [activeTab, setActiveTab] = useState("Dashboard");

  const updateDriverWard = (driverEmail: string, newWard: string) => {
    const usersStr = localStorage.getItem("ecoflow_users");
    if (usersStr) {
      const users = JSON.parse(usersStr);
      const updatedUsers = users.map((u: any) => {
        if (u.role === "driver" && u.email === driverEmail) {
          return { ...u, assignedWard: newWard, ward: newWard };
        }
        return u;
      });
      localStorage.setItem("ecoflow_users", JSON.stringify(updatedUsers));
      setDriversList(updatedUsers.filter((u: any) => u.role === "driver"));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ecoflow_session_admin");
    router.push("/login?role=admin");
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);

    const fetchKnowledgeBase = async () => {
      try {
        const res = await fetch("/api/policy-db");
        if (res.ok) {
          const data = await res.json();
          setKnowledgeBase(data.documents || []);
        }
      } catch (err) {
        console.error("Failed to load knowledge base", err);
      }
    };

    fetchKnowledgeBase();
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    const userStr = localStorage.getItem("ecoflow_session_admin");
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }
    const usersStr = localStorage.getItem("ecoflow_users");
    if (usersStr) {
      const users = JSON.parse(usersStr);
      setCitizensCount(
        users.filter((u: any) => u.role === "citizen").length
      );
      setDriversList(
        users.filter((u: any) => u.role === "driver")
      );
    }
    const pickupsStr = localStorage.getItem("ecoflow_pickups");
    if (pickupsStr) {
      setPickups(JSON.parse(pickupsStr).reverse());
    }
    const complaintsStr = localStorage.getItem("ecoflow_complaints");
    if (complaintsStr) {
      setAllComplaints(JSON.parse(complaintsStr));
    }
  };

  const completedPickups = pickups.filter((p) => p.status === "Completed").length;
  const pendingPickups = pickups.filter((p) => p.status === "Pending").length;
  const totalPickups = pickups.length;
  const completionRate = totalPickups > 0 ? Math.round((completedPickups / totalPickups) * 100) : 0;

  const dynamicCategoryData = useMemo(() => {
    if (!pickups.length) return [];
    const counts: Record<string, number> = { Organic: 0, Plastic: 0, Hazardous: 0, General: 0 };
    pickups.forEach((p) => {
      const cat = p.category?.toLowerCase() || "general";
      if (cat.includes("organic") || cat.includes("biodegradable")) counts.Organic++;
      else if (cat.includes("plastic") || cat.includes("recyclable") || cat.includes("paper")) counts.Plastic++;
      else if (cat.includes("hazard") || cat.includes("e-waste")) counts.Hazardous++;
      else counts.General++;
    });
    
    const total = pickups.length;
    return [
      { name: `Organic (${Math.round((counts.Organic / total) * 100)}%)`, value: counts.Organic, color: "#10B981" },
      { name: `Recyclable (${Math.round((counts.Plastic / total) * 100)}%)`, value: counts.Plastic, color: "#3B82F6" },
      { name: `Hazardous (${Math.round((counts.Hazardous / total) * 100)}%)`, value: counts.Hazardous, color: "#F59E0B" },
      { name: `Residual (${Math.round((counts.General / total) * 100)}%)`, value: counts.General, color: "#94A3B8" },
    ].filter((item) => item.value > 0);
  }, [pickups]);

  const dynamicWeeklyData = useMemo(() => {
    if (!pickups.length) return [];
    const sorted = [...pickups].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    const grouped = sorted.reduce((acc: any, p) => {
      const date = new Date(p.timestamp || Date.now());
      const day = date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
      if (!acc[day]) acc[day] = { collected: 0, requested: 0 };
      acc[day].requested += 1;
      if (p.status === "Completed") acc[day].collected += 1;
      return acc;
    }, {});
    
    return Object.keys(grouped).map((key) => ({
      name: key,
      collected: grouped[key].collected,
      requested: grouped[key].requested,
    }));
  }, [pickups]);

  const dynamicWardData = useMemo(() => {
    if (!pickups.length) return [];
    const grouped = pickups.reduce((acc: any, p) => {
      const ward = `Ward ${p.wardNumber || "N/A"}`;
      if (!acc[ward]) acc[ward] = { total: 0, completed: 0 };
      acc[ward].total++;
      if (p.status === "Completed") acc[ward].completed++;
      return acc;
    }, {});
    
    return Object.keys(grouped).map((ward) => {
      const rate = Math.round((grouped[ward].completed / grouped[ward].total) * 100);
      return { ward, completion: rate, rate: `${rate}% Com` };
    });
  }, [pickups]);

  const recyclingRate = useMemo(() => {
    if (!pickups.length) return "0%";
    const plasticItem = dynamicCategoryData.find(c => c.name.startsWith("Recyclable"));
    return plasticItem ? plasticItem.name.split("(")[1].replace(")", "") : "0%";
  }, [dynamicCategoryData, pickups]);

  const generateAIReport = async () => {
    if (totalPickups === 0) return;
    setIsGenerating(true);
    try {
      const response = await fetch("/api/admin-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stats: {
            totalPickups,
            completedPickups,
            pendingPickups,
            totalCitizens: citizensCount,
          },
          categories: dynamicCategoryData.length ? dynamicCategoryData : [{name: "General", value: 100, color: "#94A3B8"}],
        }),
      });
      const data = await response.json();
      setAiReport(data.report);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setUploadStatus("Error: Only PDF files are supported");
      return;
    }
    setIsUploading(true);
    setUploadStatus("Uploading & embedding document...");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch("/api/upload-policy", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (response.ok) {
        setUploadStatus(
          `Success! ${data.chunks} chunks embedded into Vector DB.`
        );
        const res = await fetch("/api/policy-db");
        if (res.ok) {
          const kbData = await res.json();
          setKnowledgeBase(kbData.documents || []);
        }
      } else {
        setUploadStatus(`Error: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
      setUploadStatus("Error: Failed to upload document");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => setUploadStatus(null), 5000);
    }
  };

  const clearKnowledgeBase = async () => {
    if (
      confirm(
        "Are you sure you want to clear the AI Knowledge Base? All trained policies will be deleted."
      )
    ) {
      try {
        await fetch("/api/policy-db", { method: "DELETE" });
        setKnowledgeBase([]);
        setUploadStatus("Knowledge Base cleared successfully.");
        setTimeout(() => setUploadStatus(null), 3000);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const deleteDocument = async (filename: string) => {
    if (confirm(`Are you sure you want to delete "${filename}" from the Knowledge Base?`)) {
      try {
        const res = await fetch(`/api/policy-db/${encodeURIComponent(filename)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setKnowledgeBase((prev) => prev.filter((doc) => doc.filename !== filename));
          setUploadStatus(`Document "${filename}" deleted successfully.`);
        } else {
          setUploadStatus(`Error: ${data.error || 'Failed to delete document'}`);
        }
        setTimeout(() => setUploadStatus(null), 3000);
      } catch (err) {
        console.error(err);
        setUploadStatus("Error: Failed to delete document");
        setTimeout(() => setUploadStatus(null), 3000);
      }
    }
  };

  // Sidebar items matching Stitch
  const sidebarItems = [
    {
      icon: <Layers className="w-5 h-5" />,
      label: "Dashboard",
      active: activeTab === "Dashboard",
      onClick: () => setActiveTab("Dashboard")
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      label: "Analytics",
      active: activeTab === "Analytics",
      onClick: () => setActiveTab("Analytics")
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: "Operations",
      active: activeTab === "Operations",
      onClick: () => setActiveTab("Operations")
    },
    {
      icon: <Cpu className="w-5 h-5" />,
      label: "AI Insights",
      active: activeTab === "AI Insights",
      onClick: () => setActiveTab("AI Insights")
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
      icon: <User className="w-5 h-5" />,
      label: "Profile",
      active: activeTab === "Profile",
      onClick: () => setActiveTab("Profile")
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F5EF] flex font-sans text-[#0F172A]">
      {/* Sidebar */}
      <Sidebar 
        items={sidebarItems} 
        variant="admin" 
        bottomContent={
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300 font-bold">
                {currentUser?.name?.charAt(0)?.toUpperCase() || "A"}
              </div>
              <div>
                <p className="text-sm font-bold text-white">{currentUser?.name || "Admin User"}</p>
                <p className="text-xs text-white/60">{currentUser?.email || "admin@ecoflow.com"}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full bg-red-500/10 hover:bg-red-500 text-red-200 hover:text-white border border-red-500/25 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        }
      />

      {/* Main Content */}
      <main className="flex-grow p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          {activeTab === "Dashboard" ? (
            <>
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">
                  Admin Intelligence Analytics
                </h1>
              </div>

              {/* Stat Cards Row — Matching Stitch */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <StatCard
                    label="Total Waste Pickups"
                    value={completedPickups.toString()}
                    trend={{ direction: "up", value: `out of ${totalPickups}` }}
                    icon={<Trash2 className="w-6 h-6 text-emerald-500" />}
                  />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <StatCard
                    label="Recycling Rate (%)"
                    value={recyclingRate}
                    trend={{ direction: "up", value: "Based on data" }}
                    icon={
                      <TrendingUp className="w-6 h-6 text-emerald-500" />
                    }
                  />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <StatCard
                    label="Citizen Complaints"
                    value={allComplaints.length.toString()}
                    trend={{ direction: allComplaints.length > 0 ? "up" : "down", value: "Total reported" }}
                    icon={
                      <AlertOctagon className="w-6 h-6 text-amber-500" />
                    }
                    className="sparkline-down"
                  />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <StatCard
                    label="AI Triage Efficiency"
                    value="96.5%"
                    trend={{ direction: "up", value: "+2.3%" }}
                    icon={
                      <BrainCircuit className="w-6 h-6 text-emerald-500" />
                    }
                  />
                </motion.div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Waste Category Breakdown — Donut */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-6 rounded-2xl border border-slate-100 shadow-lg"
                >
                  <h3 className="text-lg font-bold text-[#0F172A] mb-4">
                    Waste Category Breakdown
                  </h3>
                  <div className="flex items-center gap-6">
                    <div className="h-52 w-52 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={dynamicCategoryData.length ? dynamicCategoryData : [{name: "No Data", value: 1, color: "#e2e8f0"}]}
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={80}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {(dynamicCategoryData.length ? dynamicCategoryData : [{name: "No Data", value: 1, color: "#e2e8f0"}]).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "none",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-3">
                      {dynamicCategoryData.length > 0 ? (
                        dynamicCategoryData.map((entry) => (
                          <div
                            key={entry.name}
                            className="flex items-center text-sm text-slate-700"
                          >
                            <div
                              className="w-3 h-3 rounded-full mr-2.5 shrink-0"
                              style={{ backgroundColor: entry.color }}
                            />
                            <span className="font-medium">{entry.name}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-slate-500 italic">No pickups yet.</div>
                      )}
                    </div>
                  </div>
                </motion.div>

                {/* Weekly Waste Trends — Line */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-6 rounded-2xl border border-slate-100 shadow-lg"
                >
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-[#0F172A]">
                      Weekly Waste Trends (Last 30 Days)
                    </h3>
                  </div>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dynamicWeeklyData.length ? dynamicWeeklyData : [{name: "No Data", collected: 0, requested: 0}]}>
                        <XAxis
                          dataKey="name"
                          stroke="#94A3B8"
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                        <RechartsTooltip
                          contentStyle={{
                            borderRadius: "12px",
                            border: "none",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="collected"
                          stroke="#10B981"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          name="Collected"
                        />
                        <Line
                          type="monotone"
                          dataKey="requested"
                          stroke="#F59E0B"
                          strokeWidth={2.5}
                          strokeDasharray="5 5"
                          dot={{ r: 3 }}
                          name="Requested"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              </div>

              {/* Ward-wise + AI Predictive Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                {/* Ward-wise Collection Performance */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-100 shadow-lg"
                >
                  <h3 className="text-lg font-bold text-[#0F172A] mb-4">
                    Ward-wise Collection Performance
                  </h3>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dynamicWardData.length ? dynamicWardData : [{ward: "No Data", completion: 0, rate: "0% Com"}]}
                        margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
                      >
                        <XAxis
                          dataKey="ward"
                          stroke="#94A3B8"
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                        <RechartsTooltip
                          contentStyle={{
                            borderRadius: "12px",
                            border: "none",
                          }}
                        />
                        <Bar
                          dataKey="completion"
                          fill="#10B981"
                          radius={[4, 4, 0, 0]}
                          barSize={50}
                          label={{
                            position: "top",
                            fontSize: 11,
                            fontWeight: 600,
                            fill: "#334155",
                          }}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                {/* AI Predictive Analysis */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="lg:col-span-5 bg-[#152A20] p-6 rounded-2xl border border-emerald-900/30 shadow-lg flex flex-col"
                >
                  <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-emerald-400" />
                    AI Predictive Analysis: Next 48h Outlook
                  </h3>

                  {isGenerating ? (
                    <div className="flex-grow flex flex-col items-center justify-center py-6">
                      <Loader2 className="animate-spin mb-2 text-emerald-400" size={24} />
                      <p className="text-sm text-emerald-300 animate-pulse font-medium">
                        Analyzing Panchayat data...
                      </p>
                    </div>
                  ) : aiReport ? (
                    <div className="flex-grow">
                      <p className="text-sm text-emerald-100/80 leading-relaxed mb-4">
                        {aiReport}
                      </p>
                    </div>
                  ) : (
                    <div className="flex-grow">
                      <p className="text-sm text-emerald-100/70 leading-relaxed mb-4">
                        High probability of overflow in Ward 7 due to local
                        festival. Recommend deploying additional resources.
                      </p>
                    </div>
                  )}

                  <button
                    onClick={generateAIReport}
                    disabled={isGenerating}
                    className="w-full btn-gradient text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm transition-all hover:opacity-90 disabled:opacity-60"
                  >
                    <BrainCircuit className="w-4 h-4" />
                    View Detailed Forecast
                  </button>
                </motion.div>
              </div>

              {/* Citizen Complaints & AI Triage Queue — Data Table */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-2xl border border-slate-100 shadow-lg mb-8"
              >
                <h3 className="text-lg font-bold text-[#0F172A] mb-5">
                  Citizen Complaints &amp; AI Triage Queue
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-3 px-4">
                          ID
                        </th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-3 px-4">
                          Type
                        </th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-3 px-4">
                          Ward
                        </th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-3 px-4">
                          Severity
                        </th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-3 px-4">
                          AI Recommendation
                        </th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-3 px-4">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {allComplaints.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 px-4 text-center text-sm text-slate-500 italic">
                            No complaints or issues reported yet.
                          </td>
                        </tr>
                      )}
                      {allComplaints.map((complaint, idx) => (
                        <tr
                          key={`real-${complaint.id || idx}`}
                          className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-sm font-medium text-slate-700">
                            C-{1027 + idx}
                          </td>
                          <td className="py-3.5 px-4 text-sm text-slate-600">
                            {complaint.category || "User Report"}
                          </td>
                          <td className="py-3.5 px-4 text-sm text-slate-600">
                            {complaint.citizenWard || "Unknown"}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge
                              status={
                                complaint.priority === "High"
                                  ? "high"
                                  : complaint.priority === "Medium"
                                  ? "med"
                                  : "low"
                              }
                            />
                          </td>
                          <td className="py-3.5 px-4 text-sm text-slate-600">
                            {complaint.ai_summary || "Pending Review"}
                          </td>
                          <td className="py-3.5 px-4">
                            <button className="border border-slate-300 rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>

              {/* Policy RAG Upload Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-2xl border border-slate-100 shadow-lg mb-8"
              >
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <BrainCircuit className="text-emerald-500" size={22} />
                      AI Policy Knowledge Base (RAG)
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      Upload Government Solid Waste Management Rules (PDF) to
                      train the Citizen Chatbot.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-colors flex items-center gap-2 shadow-sm"
                    >
                      {isUploading ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <UploadCloud size={18} />
                      )}
                      {isUploading ? "Processing PDF..." : "Upload Policy PDF"}
                    </button>
                  </div>
                </div>
                {uploadStatus && (
                  <div
                    className={`mt-4 p-3 rounded-xl text-sm font-medium ${
                      uploadStatus.startsWith("Error")
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {uploadStatus.startsWith("Error") ? (
                        <AlertOctagon size={16} />
                      ) : (
                        <CheckCircle size={16} />
                      )}
                      {uploadStatus}
                    </div>
                  </div>
                )}
                {knowledgeBase.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-6">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                        Trained Documents
                      </h4>
                      <button
                        onClick={clearKnowledgeBase}
                        className="text-xs text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1"
                      >
                        <Trash2 size={12} /> Clear Database
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {knowledgeBase.map((doc, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-sm flex items-start gap-3"
                        >
                          <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
                            <FileText size={20} />
                          </div>
                          <div className="overflow-hidden flex-1">
                            <p
                              className="font-bold text-slate-800 text-sm truncate"
                              title={doc.filename}
                            >
                              {doc.filename}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {doc.chunkCount} chunks extracted
                            </p>
                          </div>
                          <button
                            onClick={() => deleteDocument(doc.filename)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete Document"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </>
          ) : activeTab === "Operations" ? (
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="bg-white p-6 rounded-2xl border border-slate-100 shadow-lg"
             >
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-emerald-100 p-3 rounded-xl text-emerald-600">
                    <User size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-[#0F172A]">Active Drivers Fleet</h3>
                    <p className="text-sm text-slate-500">Manage drivers and their assigned wards</p>
                  </div>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-4 px-6">Driver Info</th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-4 px-6">Vehicle No.</th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-4 px-6">Assigned Ward</th>
                        <th className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider py-4 px-6">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {driversList.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-12 px-6 text-center">
                            <div className="flex flex-col items-center gap-3 text-slate-400">
                              <User size={32} className="opacity-40" />
                              <p className="text-sm font-medium">No active drivers found.</p>
                            </div>
                          </td>
                        </tr>
                      )}
                      {driversList.map((driver, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 transition-colors group">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shadow-sm">
                                {driver.name?.charAt(0)?.toUpperCase() || "D"}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-slate-800">{driver.name || "Driver Name"}</span>
                                <span className="text-xs text-slate-500">{driver.email || "No Email"}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className="inline-flex font-mono text-xs font-bold bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-1 rounded-md">
                              {driver.vehicleNumber || `KL-01-EK-${2340 + idx}`}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div className="relative inline-flex items-center">
                              <Map className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                              <select 
                                value={driver.assignedWard || driver.ward || `Ward ${Math.max(1, idx * 2)}`}
                                onChange={(e) => updateDriverWard(driver.email, e.target.value)}
                                className="pl-8 pr-8 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:border-emerald-300 focus:border-emerald-500 transition-all outline-none appearance-none cursor-pointer shadow-sm"
                              >
                                {[...Array(15)].map((_, i) => (
                                  <option key={i} value={`Ward ${i+1}`}>Ward {i+1}</option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
                              On Duty
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center h-[60vh] bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6 text-emerald-600">
                {activeTab === "Analytics" && <BarChart3 size={40} />}
                {activeTab === "Operations" && <Settings size={40} />}
                {activeTab === "AI Insights" && <Cpu size={40} />}
                {activeTab === "Reports" && <FileText size={40} />}
                {activeTab === "Settings" && <Settings size={40} />}
                {activeTab === "Profile" && <User size={40} />}
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">
                {activeTab}
              </h2>
              <p className="text-slate-500 max-w-md text-center">
                This module is currently under development. You will be able to access {activeTab.toLowerCase()} features here soon.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
