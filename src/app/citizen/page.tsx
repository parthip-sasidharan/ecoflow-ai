"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, CheckCircle2, AlertTriangle, Trash2, Info, Loader2, Clock, CheckCircle, Package, LogOut, User as UserIcon } from "lucide-react";
import { useRouter } from 'next/navigation';
import Chatbot from '../../components/Chatbot';

export default function CitizenDashboard() {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPickupRequested, setIsPickupRequested] = useState(false);
  const [myPickups, setMyPickups] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // Complaint States
  const [complaintText, setComplaintText] = useState("");
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState(false);
  const [complaintResult, setComplaintResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load user session and pickups on mount
  useEffect(() => {
    const sessionStr = localStorage.getItem('ecoflow_session');
    if (sessionStr) {
      const user = JSON.parse(sessionStr);
      setCurrentUser(user);
    } else {
      // Mock user if they bypassed login for demo purposes
      setCurrentUser({ name: "Demo Citizen", email: "demo@citizen.com" });
    }
    loadPickups();
    
    // Auto-refresh pickups every 3 seconds to see HKS updates
    const interval = setInterval(loadPickups, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadPickups = () => {
    const pickupsStr = localStorage.getItem('ecoflow_pickups');
    if (pickupsStr) {
      const allPickups = JSON.parse(pickupsStr);
      // Filter by current user's email if available
      const userStr = localStorage.getItem('ecoflow_session');
      const user = userStr ? JSON.parse(userStr) : null;
      
      let filtered = allPickups;
      if (user && user.email) {
        filtered = allPickups.filter((p: any) => p.email === user.email);
      }
      
      // Sort newest first
      setMyPickups(filtered.reverse());
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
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
      const response = await fetch('/api/analyze-waste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: image })
      });

      if (!response.ok) {
        throw new Error("Failed to analyze image");
      }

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
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const requestPickup = () => {
    if (!result || isPickupRequested) return;

    // Generate random coordinates near Trivandrum (Base: 8.5260, 76.9420)
    const lat = 8.5260 + (Math.random() - 0.5) * 0.03;
    const lng = 76.9420 + (Math.random() - 0.5) * 0.03;

    const newPickup = {
      id: Date.now().toString(),
      citizenName: currentUser?.name || "Citizen",
      email: currentUser?.email || "Unknown",
      citizenWardId: currentUser?.wardId || "Unknown",
      citizenWard: currentUser?.ward || "Unknown",
      category: result.category,
      binColor: result.binColor,
      status: 'Pending',
      timestamp: new Date().toISOString(),
      pos: [lat, lng]
    };

    const existingStr = localStorage.getItem('ecoflow_pickups');
    const existing = existingStr ? JSON.parse(existingStr) : [];
    
    const updated = [newPickup, ...existing];
    localStorage.setItem('ecoflow_pickups', JSON.stringify(updated));
    
    setIsPickupRequested(true);
    loadPickups(); // Refresh list immediately
  };

  const submitComplaint = async () => {
    if (!complaintText.trim()) return;
    setIsSubmittingComplaint(true);
    setComplaintResult(null);

    try {
      const response = await fetch('/api/complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          complaint: complaintText, 
          citizenName: currentUser?.name,
          citizenWardId: currentUser?.wardId,
          citizenWard: currentUser?.ward
        })
      });
      const data = await response.json();
      
      if (data.result) {
        setComplaintResult(data.result);
        
        // Save complaint to localStorage
        const newComplaint = {
          id: Date.now().toString(),
          citizenName: currentUser?.name || "Citizen",
          citizenWardId: currentUser?.wardId || "Unknown",
          citizenWard: currentUser?.ward || "Unknown",
          originalText: complaintText,
          ...data.result,
          timestamp: new Date().toISOString()
        };
        const existingStr = localStorage.getItem('ecoflow_complaints');
        const existing = existingStr ? JSON.parse(existingStr) : [];
        localStorage.setItem('ecoflow_complaints', JSON.stringify([newComplaint, ...existing]));
        
        setComplaintText(""); // Clear input
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmittingComplaint(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ecoflow_session');
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-eco-bg py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
          <div>
            <h1 className="text-4xl font-extrabold text-eco-dark-green tracking-tight">Citizen Portal</h1>
            <p className="text-eco-green font-medium mt-1">Smart Waste Management</p>
          </div>
          
          <div className="flex items-center gap-4 bg-white/60 px-4 py-2 rounded-2xl border border-white/50 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="bg-emerald-100 p-2 rounded-full">
                <UserIcon className="text-emerald-600" size={20} />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm leading-tight">{currentUser?.name || "Citizen"}</p>
                <p className="text-[10px] text-slate-500 font-medium">Ward: {currentUser?.ward || "Unassigned"}</p>
              </div>
            </div>
            <div className="w-px h-8 bg-slate-200 mx-2"></div>
            <button 
              onClick={handleLogout}
              className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-2 rounded-xl transition-colors flex items-center gap-1 text-sm font-bold"
            >
              <LogOut size={18} /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Upload Section */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-8"
          >
            <div className="glass p-8 rounded-3xl">
              <h2 className="text-2xl font-bold text-eco-dark-green mb-6">Upload Waste</h2>
              
              {!image ? (
                <div 
                  className="border-2 border-dashed border-eco-green/40 rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-eco-green/5 transition-colors h-64"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud className="text-eco-green mb-4" size={48} />
                  <p className="text-eco-dark-green font-medium">Click to upload an image</p>
                  <p className="text-sm text-eco-dark-green/60 mt-2">JPG, PNG up to 5MB</p>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden h-64 border border-white/40 shadow-sm">
                  <img src={image} alt="Waste preview" className="w-full h-full object-cover" />
                  <button 
                    onClick={clearImage}
                    className="absolute top-3 right-3 bg-red-500/80 hover:bg-red-500 text-white p-2 rounded-full backdrop-blur-sm transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              )}

              <div className="mt-6 flex justify-center">
                <button
                  onClick={analyzeWaste}
                  disabled={!image || isAnalyzing}
                  className="w-full bg-gradient-to-r from-eco-green to-eco-light-green text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="animate-spin mr-2" size={20} />
                      Analyzing with AI...
                    </>
                  ) : (
                    'Analyze Waste'
                  )}
                </button>
              </div>
              
              {error && (
                <div className="mt-4 p-4 bg-red-50 text-red-600 rounded-xl flex items-start text-sm">
                  <AlertTriangle className="mr-2 shrink-0" size={18} />
                  <p>{error}</p>
                </div>
              )}
            </div>

            {/* My Pickups Section */}
            <div className="glass p-8 rounded-3xl flex-grow">
              <h2 className="text-2xl font-bold text-eco-dark-green mb-6">My Recent Pickups</h2>
              {myPickups.length === 0 ? (
                <p className="text-slate-500 text-sm text-center italic py-4">No pickups requested yet.</p>
              ) : (
                <div className="space-y-3 overflow-y-auto max-h-[300px] custom-scrollbar pr-2">
                  {myPickups.map((pickup) => (
                    <div key={pickup.id} className="bg-white/60 p-4 rounded-xl border border-white/40 flex justify-between items-center shadow-sm hover:shadow-md transition-shadow">
                      <div>
                        <p className="font-bold text-eco-dark-green text-sm flex items-center gap-1">
                          <Package size={14} className="text-emerald-500" /> {pickup.category}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{new Date(pickup.timestamp).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col items-end">
                        {pickup.status === 'Pending' ? (
                          <span className="flex items-center gap-1 bg-amber-100 text-amber-700 text-xs font-bold px-3 py-1.5 rounded-lg border border-amber-200">
                            <Clock size={14} /> Pending HKS
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1.5 rounded-lg border border-emerald-200">
                            <CheckCircle size={14} /> Collected
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* Results Section */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass p-8 rounded-3xl h-fit sticky top-8"
          >
            <h2 className="text-2xl font-bold text-eco-dark-green mb-6">AI Intelligence</h2>
            
            {!result && !isAnalyzing && (
              <div className="h-64 flex flex-col items-center justify-center text-eco-dark-green/40 border border-white/20 rounded-2xl bg-white/20">
                <Info size={48} className="mb-4 opacity-50" />
                <p>Upload an image to see the AI analysis</p>
              </div>
            )}

            {isAnalyzing && (
              <div className="h-64 flex flex-col items-center justify-center">
                <div className="relative w-24 h-24 mb-4">
                  <div className="absolute inset-0 border-4 border-eco-green/20 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-eco-green rounded-full border-t-transparent animate-spin"></div>
                </div>
                <p className="text-eco-dark-green font-medium animate-pulse">Running Neural Network...</p>
                <p className="text-xs text-eco-dark-green/60 mt-2">Checking segregation quality</p>
              </div>
            )}

            <AnimatePresence>
              {result && !isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div className="bg-white/60 p-4 rounded-xl border border-white/40 flex justify-between items-center shadow-sm">
                    <div>
                      <p className="text-sm text-eco-dark-green/70 font-medium">Category</p>
                      <p className="text-xl font-bold text-eco-dark-green">{result.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-eco-dark-green/70 font-medium">Confidence</p>
                      <p className="text-xl font-bold text-eco-green">{result.confidence}%</p>
                    </div>
                  </div>

                  <div className="bg-white/60 p-4 rounded-xl border border-white/40 shadow-sm">
                    <p className="text-sm text-eco-dark-green/70 font-medium mb-1">Disposal Method</p>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${
                        result.binColor?.toLowerCase().includes('blue') ? 'bg-blue-500' :
                        result.binColor?.toLowerCase().includes('green') ? 'bg-green-500' :
                        result.binColor?.toLowerCase().includes('red') ? 'bg-red-500' :
                        result.binColor?.toLowerCase().includes('yellow') ? 'bg-yellow-500' :
                        'bg-gray-800'
                      }`} />
                      <p className="font-bold text-eco-dark-green">{result.binColor}</p>
                      {result.recyclable && (
                        <span className="ml-auto bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full flex items-center font-bold">
                          <CheckCircle2 size={12} className="mr-1" />
                          Recyclable
                        </span>
                      )}
                    </div>
                  </div>

                  {result.warning && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="bg-orange-50 border border-orange-200 p-4 rounded-xl shadow-sm text-orange-800"
                    >
                      <div className="flex items-start">
                        <AlertTriangle className="mr-2 shrink-0 mt-0.5" size={18} />
                        <div>
                          <p className="font-bold text-sm">Segregation Warning</p>
                          <p className="text-sm mt-1">{result.warning}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  <div className="bg-white/60 p-4 rounded-xl border border-white/40 shadow-sm">
                    <p className="text-sm text-eco-dark-green/70 font-medium mb-2">Instructions</p>
                    <p className="text-sm text-eco-dark-green">{result.instructions}</p>
                  </div>

                  <button 
                    onClick={requestPickup}
                    disabled={isPickupRequested || result.category === 'Not Waste'}
                    className={`w-full mt-4 font-bold py-3 px-6 rounded-xl border shadow-sm transition-all flex items-center justify-center gap-2 ${
                      isPickupRequested 
                        ? 'bg-emerald-100 border-emerald-200 text-emerald-700 cursor-not-allowed' 
                        : 'bg-white hover:bg-gray-50 border-eco-green/30 text-eco-dark-green'
                    }`}
                  >
                    {isPickupRequested ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Pickup Requested Successfully!
                      </>
                    ) : (
                      'Request Pickup'
                    )}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

          </motion.div>
        </div>
      </div>

      {/* Complaint Intelligence Module */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 glass p-8 rounded-3xl border border-rose-100/50 flex flex-col mb-12">
        <h2 className="text-2xl font-bold text-slate-800 mb-2 flex items-center gap-2">
          <AlertTriangle className="text-rose-500" /> Report an Issue
        </h2>
        <p className="text-slate-600 mb-6 text-sm leading-relaxed">
          Garbage not collected? Illegal dumping? Describe the issue in your own words (English or Malayalam) and our AI will route it to the right department.
        </p>
        
        <textarea 
          value={complaintText}
          onChange={(e) => setComplaintText(e.target.value)}
          placeholder="E.g., Someone dumped plastic waste near the school in Ward 4..."
          className="w-full h-32 bg-white/70 border border-slate-200 rounded-2xl p-4 text-slate-700 focus:ring-2 focus:ring-rose-500 outline-none resize-none mb-4"
        />
        
        <button 
          onClick={submitComplaint}
          disabled={!complaintText.trim() || isSubmittingComplaint}
          className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 px-6 rounded-2xl shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSubmittingComplaint ? (
            <><Loader2 className="animate-spin" size={20} /> AI is analyzing complaint...</>
          ) : (
            <><AlertTriangle size={20} /> Submit Complaint</>
          )}
        </button>

        {/* Complaint Result Feedback */}
        <AnimatePresence>
          {complaintResult && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }} 
              animate={{ opacity: 1, height: 'auto' }} 
              className="mt-6 bg-rose-50 border border-rose-100 p-4 rounded-2xl overflow-hidden"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={20} />
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Complaint Registered Successfully</h4>
                  <p className="text-xs text-slate-600 mt-1 mb-3">AI Analysis Complete</p>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white p-2 rounded-lg border border-rose-100 shadow-sm">
                      <span className="text-slate-400 block mb-0.5">Category</span>
                      <strong className="text-slate-700">{complaintResult.category}</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-rose-100 shadow-sm">
                      <span className="text-slate-400 block mb-0.5">Priority</span>
                      <strong className={complaintResult.priority === 'High' ? 'text-rose-600' : 'text-amber-600'}>{complaintResult.priority}</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-rose-100 shadow-sm col-span-2 flex justify-between items-center">
                      <div>
                        <span className="text-slate-400 block mb-0.5">Assigned Department</span>
                        <strong className="text-emerald-700">{complaintResult.department}</strong>
                      </div>
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider">Routed</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* AI Chatbot */}
      <Chatbot />
    </div>
  );
}
