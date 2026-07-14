"use client";

import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import { TrendingUp, Users, Trash2, AlertOctagon, Loader2, BrainCircuit, Activity, CheckCircle, Clock, Map, User, UploadCloud, FileText } from "lucide-react";
import { useState, useEffect, useRef } from "react";

// Mock historical data for the line chart (since we don't have months of real data yet)
const trendData = [
  { name: "Jan", plastic: 4000, organic: 2400 },
  { name: "Feb", plastic: 3000, organic: 1398 },
  { name: "Mar", plastic: 2000, organic: 9800 },
  { name: "Apr", plastic: 2780, organic: 3908 },
  { name: "May", plastic: 1890, organic: 4800 },
  { name: "Jun", plastic: 2390, organic: 3800 },
];

const COLORS = ["#2E7D32", "#42A5F5", "#8D6E63", "#FF8042", "#9C27B0", "#F44336"];

export default function AdminDashboard() {
  const [pickups, setPickups] = useState<any[]>([]);
  const [citizensCount, setCitizensCount] = useState(0);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [wardData, setWardData] = useState<any[]>([]);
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
    
    // Fetch Knowledge Base Documents
    const fetchKnowledgeBase = async () => {
      try {
        const res = await fetch('/api/policy-db');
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
    // Load Users Count
    const usersStr = localStorage.getItem('ecoflow_users');
    if (usersStr) {
      const users = JSON.parse(usersStr);
      setCitizensCount(users.filter((u: any) => u.role === 'citizen').length);
    }

    // Load Pickups & Calculate Stats
    const pickupsStr = localStorage.getItem('ecoflow_pickups');
    if (pickupsStr) {
      const allPickups = JSON.parse(pickupsStr);
      setPickups(allPickups.reverse()); // Newest first

      // Calculate Category Distribution dynamically
      const catCount: Record<string, number> = {};
      allPickups.forEach((p: any) => {
        catCount[p.category] = (catCount[p.category] || 0) + 1;
      });
      
      const newCategoryData = Object.keys(catCount).map(key => ({
        name: key,
        value: catCount[key]
      }));
      
      // If empty, provide a fallback so the pie chart doesn't crash
      setCategoryData(newCategoryData.length > 0 ? newCategoryData : [{ name: "No Data", value: 1 }]);

      // Calculate Ward-wise Distribution
      const wCount: Record<string, number> = {};
      allPickups.forEach((p: any) => {
        const wardLabel = p.citizenWard && p.citizenWard !== "Unknown" ? `Ward ${p.citizenWardId}` : "Unassigned";
        wCount[wardLabel] = (wCount[wardLabel] || 0) + 1;
      });
      const newWardData = Object.keys(wCount).map(key => ({
        ward: key,
        requests: wCount[key]
      }));
      setWardData(newWardData);
    }

    // Load Complaints
    const complaintsStr = localStorage.getItem('ecoflow_complaints');
    if (complaintsStr) {
      setAllComplaints(JSON.parse(complaintsStr));
    }
  };

  const completedPickups = pickups.filter(p => p.status === 'Completed').length;
  const pendingPickups = pickups.filter(p => p.status === 'Pending').length;
  const totalPickups = pickups.length;
  const completionRate = totalPickups > 0 ? Math.round((completedPickups / totalPickups) * 100) : 0;

  const generateAIReport = async () => {
    if (totalPickups === 0) return;
    setIsGenerating(true);
    try {
      const response = await fetch('/api/admin-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stats: { totalPickups, completedPickups, pendingPickups, totalCitizens: citizensCount },
          categories: categoryData
        })
      });
      const data = await response.json();
      setAiReport(data.report);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setUploadStatus("Error: Only PDF files are supported");
      return;
    }

    setIsUploading(true);
    setUploadStatus("Uploading & embedding document...");

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload-policy', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (response.ok) {
        setUploadStatus(`Success! ${data.chunks} chunks embedded into Vector DB.`);
        
        // Refresh knowledge base list
        const res = await fetch('/api/policy-db');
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
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setTimeout(() => setUploadStatus(null), 5000);
    }
  };

  const clearKnowledgeBase = async () => {
    if (confirm("Are you sure you want to clear the AI Knowledge Base? All trained policies will be deleted.")) {
      try {
        await fetch('/api/policy-db', { method: 'DELETE' });
        setKnowledgeBase([]);
        setUploadStatus("Knowledge Base cleared successfully.");
        setTimeout(() => setUploadStatus(null), 3000);
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-eco-bg py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-eco-dark-green tracking-tight">Intelligence Dashboard</h1>
            <p className="mt-2 text-lg text-eco-dark-green/70">
              Panchayat Waste Analytics & AI Predictions
            </p>
          </div>
          <button 
            onClick={generateAIReport}
            disabled={isGenerating || totalPickups === 0}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-emerald-200 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isGenerating ? <Loader2 className="animate-spin" size={20} /> : <BrainCircuit size={20} />}
            Generate AI Report
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass p-6 rounded-3xl border border-white/40">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-eco-dark-green">Total Requests</h3>
              <Trash2 className="text-eco-green" size={24} />
            </div>
            <p className="text-3xl font-extrabold text-eco-dark-green">{totalPickups}</p>
            <p className="text-sm text-green-600 mt-2 flex items-center font-bold">
              {completedPickups} Completed
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass p-6 rounded-3xl border border-white/40">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-eco-dark-green">Registered Citizens</h3>
              <Users className="text-eco-sky" size={24} />
            </div>
            <p className="text-3xl font-extrabold text-eco-dark-green">{citizensCount}</p>
            <p className="text-sm text-eco-sky mt-2 flex items-center font-bold">
              Active Network
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass p-6 rounded-3xl border border-white/40 relative overflow-hidden">
            <div className="absolute bottom-0 left-0 right-0 bg-emerald-100 -z-10 transition-all duration-1000" style={{ height: `${completionRate}%` }} />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-eco-dark-green">Collection Rate</h3>
              <div className="w-6 h-6 rounded-full border-4 border-eco-green border-t-eco-green/20" />
            </div>
            <p className="text-3xl font-extrabold text-eco-dark-green">{completionRate}%</p>
            <p className="text-sm text-eco-dark-green/60 mt-2 font-medium">Target: 100%</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass p-6 rounded-3xl border border-amber-200 bg-amber-50/50">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-amber-800">Pending Actions</h3>
              <AlertOctagon className="text-amber-500" size={24} />
            </div>
            <p className="text-3xl font-extrabold text-amber-800">{pendingPickups}</p>
            <p className="text-sm text-amber-600 mt-2 font-medium">Awaiting HKS Pickup</p>
          </motion.div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Dynamic Pie Chart */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass p-6 rounded-3xl border border-white/40 flex flex-col">
            <h3 className="text-xl font-bold text-eco-dark-green mb-2">Live Category Distribution</h3>
            <div className="flex-grow flex items-center justify-center">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.name === 'No Data' ? '#e2e8f0' : COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="flex justify-center flex-wrap gap-4 mt-2">
              {categoryData.map((entry, index) => (
                <div key={entry.name} className="flex items-center text-sm font-medium text-eco-dark-green">
                  <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: entry.name === 'No Data' ? '#e2e8f0' : COLORS[index % COLORS.length] }} />
                  {entry.name} ({entry.value})
                </div>
              ))}
            </div>
          </motion.div>

          {/* Static Trend Line Chart */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass p-6 rounded-3xl border border-white/40">
            <h3 className="text-xl font-bold text-eco-dark-green mb-6">Historical Waste Generation</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <XAxis dataKey="name" stroke="#8D6E63" />
                  <YAxis stroke="#8D6E63" />
                  <RechartsTooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                  <Line type="monotone" dataKey="organic" stroke="#2E7D32" strokeWidth={3} />
                  <Line type="monotone" dataKey="plastic" stroke="#42A5F5" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        {/* Ward-wise Chart Row */}
        <div className="grid grid-cols-1 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass p-6 rounded-3xl border border-white/40">
            <h3 className="text-xl font-bold text-eco-dark-green mb-6 flex items-center gap-2">
              <Map className="text-emerald-500" size={24} /> Ward-wise Waste Generation
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wardData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                  <XAxis dataKey="ward" stroke="#8D6E63" tick={{fill: '#475569', fontSize: 12}} />
                  <YAxis stroke="#8D6E63" tick={{fill: '#475569'}} />
                  <RechartsTooltip cursor={{fill: 'rgba(16, 185, 129, 0.1)'}} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                  <Bar dataKey="requests" fill="#10B981" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {wardData.length === 0 && (
               <p className="text-center text-slate-500 italic mt-[-100px]">No ward data available yet.</p>
            )}
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* AI Predictive Analysis Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2 glass p-8 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
            <div className="flex items-start">
              <div className="bg-emerald-100 p-3 rounded-2xl shadow-sm mr-6 shrink-0">
                {isGenerating ? (
                  <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                ) : (
                  <BrainCircuit className="w-8 h-8 text-emerald-600" />
                )}
              </div>
              <div>
                <h3 className="text-xl font-bold text-emerald-900 mb-2">Live AI Predictive Analysis</h3>
                
                {isGenerating ? (
                  <p className="text-emerald-700 animate-pulse font-medium">Llama 3.1 is analyzing current Panchayat data...</p>
                ) : aiReport ? (
                  <div className="bg-white/80 border border-emerald-100 p-5 rounded-2xl shadow-sm">
                    <p className="font-bold text-emerald-900 mb-1">Executive Summary:</p>
                    <p className="text-emerald-800 leading-relaxed italic">"{aiReport}"</p>
                  </div>
                ) : (
                  <p className="text-slate-600">
                    Click <strong>Generate AI Report</strong> to run a real-time analysis on today's waste collection data. The Llama 3 engine will provide actionable recommendations for Panchayat operations.
                  </p>
                )}
              </div>
            </div>
          </motion.div>

          {/* Recent Activity Table */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass p-6 rounded-3xl border border-white/40 h-80 flex flex-col">
            <h3 className="text-xl font-bold text-eco-dark-green mb-4 flex items-center gap-2">
              <Activity className="text-eco-sky" size={20} /> Recent Activity
            </h3>
            <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 space-y-3">
              {pickups.length === 0 ? (
                <p className="text-slate-500 text-sm text-center mt-10 italic">No activity yet.</p>
              ) : (
                pickups.map(pickup => (
                  <div key={pickup.id} className="bg-white/50 p-3 rounded-xl border border-white/60 flex justify-between items-center shadow-sm">
                    <div>
                      <p className="font-bold text-sm text-slate-800 truncate w-40 flex items-center gap-1">
                        {pickup.citizenName}
                      </p>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Map size={10}/> {pickup.citizenWard || "Ward Unassigned"}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{pickup.category}</p>
                    </div>
                    {pickup.status === 'Pending' ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-1 rounded-md">
                        <Clock size={10} /> Pending
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-1 rounded-md">
                        <CheckCircle size={10} /> Collected
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>

        {/* Policy RAG Upload Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 glass p-6 rounded-3xl border border-emerald-100/50">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <BrainCircuit className="text-emerald-500" size={24} /> 
                AI Policy Knowledge Base (RAG)
              </h3>
              <p className="text-sm text-slate-500 mt-1">Upload Government Solid Waste Management Rules (PDF) to train the Citizen Chatbot.</p>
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
                {isUploading ? <Loader2 className="animate-spin" size={18} /> : <UploadCloud size={18} />}
                {isUploading ? "Processing PDF..." : "Upload Policy PDF"}
              </button>
            </div>
          </div>
          {uploadStatus && (
            <div className={`mt-4 p-3 rounded-xl text-sm font-medium ${uploadStatus.startsWith('Error') ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              <div className="flex items-center gap-2">
                {uploadStatus.startsWith('Error') ? <AlertOctagon size={16} /> : <CheckCircle size={16} />}
                {uploadStatus}
              </div>
            </div>
          )}

          {/* List of uploaded documents */}
          {knowledgeBase.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Trained Documents</h4>
                <button onClick={clearKnowledgeBase} className="text-xs text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1">
                  <Trash2 size={12} /> Clear Database
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {knowledgeBase.map((doc, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-start gap-3">
                    <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
                      <FileText size={20} />
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-bold text-slate-800 text-sm truncate" title={doc.filename}>{doc.filename}</p>
                      <p className="text-xs text-slate-500 mt-1">{doc.chunkCount} knowledge chunks extracted</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Complaints Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 glass p-6 rounded-3xl border border-rose-100/50 mb-12">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <AlertOctagon className="text-rose-500" size={24} /> 
            Citizen Complaints & AI Triage
            <span className="bg-rose-100 text-rose-700 text-xs py-1 px-3 rounded-full ml-2">{allComplaints.length} Total</span>
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allComplaints.length === 0 ? (
              <p className="text-slate-500 italic col-span-full text-center py-8">No complaints registered yet.</p>
            ) : (
              allComplaints.map(complaint => (
                <div key={complaint.id} className="bg-white/80 p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow flex flex-col relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${complaint.priority === 'High' ? 'bg-rose-500' : complaint.priority === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  
                  <div className="flex justify-between items-start mb-2 pl-2">
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">{complaint.category}</span>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider ${complaint.priority === 'High' ? 'bg-rose-100 text-rose-700' : complaint.priority === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {complaint.priority}
                    </span>
                  </div>
                  <div className="pl-2 mb-3">
                     <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                        <User size={10} /> {complaint.citizenName} <Map size={10} className="ml-2"/> {complaint.citizenWard || "Ward Unassigned"}
                     </span>
                  </div>
                  
                  <p className="text-slate-800 text-sm font-medium italic mb-4 pl-2 flex-grow">"{complaint.originalText}"</p>
                  
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mt-auto ml-2">
                    <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider mb-1">AI Recommendation</p>
                    <p className="text-xs text-slate-700">{complaint.ai_summary}</p>
                    <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between items-center">
                      <span className="text-[10px] text-slate-500">{new Date(complaint.timestamp).toLocaleDateString()}</span>
                      <span className="text-xs font-bold text-emerald-700">{complaint.department}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

      </div>
    </div>
  );
}
