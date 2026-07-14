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
import { useState, useEffect, useRef } from "react";
import Sidebar from "@/components/shared/Sidebar";
import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";

// Stitch-matching chart data
const weeklyTrendData = [
  { name: "5. Jan", collected: 120, predicted: 110 },
  { name: "9 Jan", collected: 180, predicted: 150 },
  { name: "10 Jan", collected: 160, predicted: 170 },
  { name: "14 Jan", collected: 200, predicted: 190 },
  { name: "17 Jan", collected: 280, predicted: 230 },
  { name: "20 Jan", collected: 250, predicted: 260 },
  { name: "27 Jan", collected: 310, predicted: 280 },
  { name: "28 Dec", collected: 290, predicted: 300 },
  { name: "30 Dec", collected: 350, predicted: 320 },
];

const categoryDataDefault = [
  { name: "Organic (45%)", value: 45, color: "#10B981" },
  { name: "Recyclable (30%)", value: 30, color: "#3B82F6" },
  { name: "Hazardous (10%)", value: 10, color: "#F59E0B" },
  { name: "Residual (15%)", value: 15, color: "#94A3B8" },
];

const wardPerformanceData = [
  { ward: "Kochi Central", completion: 70.5, rate: "80% Com" },
  { ward: "Trivandrum North", completion: 59.5, rate: "75% Com" },
  { ward: "Kozhikode South", completion: 18.0, rate: "20% Com" },
  { ward: "Thrissur East", completion: 18.2, rate: "20% Com" },
];

// Mock complaints for the triage table
const mockComplaints = [
  {
    id: "C-1024",
    type: "Overflowing Bin",
    ward: "Kochi Central",
    severity: "high" as const,
    aiRecommendation: "Deploy Truck Now",
    action: "Dispatch",
  },
  {
    id: "C-1025",
    type: "Missed Pickup",
    ward: "Trivandrum North",
    severity: "med" as const,
    aiRecommendation: "Schedule Tomorrow",
    action: "Schedule",
  },
  {
    id: "C-1026",
    type: "General Inquiry",
    ward: "Kozhikode South",
    severity: "low" as const,
    aiRecommendation: "Auto-Reply Sent",
    action: "Review",
  },
];

export default function AdminDashboard() {
  const [pickups, setPickups] = useState<any[]>([]);
  const [citizensCount, setCitizensCount] = useState(0);
  const [allComplaints, setAllComplaints] = useState<any[]>([]);

  // RAG States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [knowledgeBase, setKnowledgeBase] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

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
    const usersStr = localStorage.getItem("ecoflow_users");
    if (usersStr) {
      const users = JSON.parse(usersStr);
      setCitizensCount(
        users.filter((u: any) => u.role === "citizen").length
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

  const completedPickups = pickups.filter(
    (p) => p.status === "Completed"
  ).length;
  const pendingPickups = pickups.filter(
    (p) => p.status === "Pending"
  ).length;
  const totalPickups = pickups.length;
  const completionRate =
    totalPickups > 0
      ? Math.round((completedPickups / totalPickups) * 100)
      : 0;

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
          categories: categoryDataDefault,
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
      setUploadStatus("Failed to upload document");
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

  // Sidebar items matching Stitch
  const sidebarItems = [
    {
      icon: <Layers className="w-5 h-5" />,
      label: "Dashboard",
      active: true,
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      label: "Analytics",
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: "Operations",
    },
    {
      icon: <Cpu className="w-5 h-5" />,
      label: "AI Insights",
    },
    {
      icon: <FileText className="w-5 h-5" />,
      label: "Reports",
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: "Settings",
    },
    {
      icon: <User className="w-5 h-5" />,
      label: "Profile",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F5EF] flex font-sans text-[#0F172A]">
      {/* Sidebar */}
      <Sidebar items={sidebarItems} variant="admin" />

      {/* Main Content */}
      <main className="flex-grow p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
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
                label="Total Waste Collected (Tons)"
                value="12,450"
                trend={{ direction: "up", value: "+5.2%" }}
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
                value="42.8%"
                trend={{ direction: "up", value: "+1.1%" }}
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
                value={allComplaints.length || 315}
                trend={{ direction: "down", value: "-8.4%" }}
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
                        data={categoryDataDefault}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryDataDefault.map((entry, index) => (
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
                  {categoryDataDefault.map((entry) => (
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
                  ))}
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
                  <LineChart data={weeklyTrendData}>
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
                      dataKey="predicted"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      strokeDasharray="5 5"
                      dot={{ r: 3 }}
                      name="Predicted"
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
                    data={wardPerformanceData}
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
                  {mockComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-sm font-medium text-slate-700">
                        {complaint.id}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-600">
                        {complaint.type}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-600">
                        {complaint.ward}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={complaint.severity} />
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-600">
                        {complaint.aiRecommendation}
                      </td>
                      <td className="py-3.5 px-4">
                        <button className="border border-slate-300 rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                          {complaint.action}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {/* Also show real complaints from localStorage */}
                  {allComplaints.slice(0, 5).map((complaint, idx) => (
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
                      <div className="overflow-hidden">
                        <p
                          className="font-bold text-slate-800 text-sm truncate"
                          title={doc.filename}
                        >
                          {doc.filename}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {doc.chunkCount} knowledge chunks extracted
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
