"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Leaf, User, Truck, ShieldCheck, ArrowRight, Lock, Mail, AlertCircle, CheckCircle2, Map } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();

  const PANCHAYAT_WARDS = [
    { id: "1", name: "Market Area" },
    { id: "2", name: "Temple Road" },
    { id: "3", name: "Hospital Junction" },
    { id: "4", name: "School Ward" },
    { id: "5", name: "River Side" },
  ];
  
  // UI States
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<'citizen' | 'driver' | 'admin'>('citizen');
  const [isLoading, setIsLoading] = useState(false);
  
  // Form States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ward, setWard] = useState(PANCHAYAT_WARDS[0].id);
  
  // Feedback States
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Clear messages when switching modes
  useEffect(() => {
    setError('');
    setSuccess('');
    setEmail('');
    setPassword('');
    setName('');
  }, [isRegister]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    // Simulate slight network delay
    setTimeout(() => {
      const usersStr = localStorage.getItem('ecoflow_users');
      const users = usersStr ? JSON.parse(usersStr) : [];

      if (isRegister) {
        // --- REGISTRATION LOGIC ---
        // Check if user already exists
        const userExists = users.some((u: any) => u.email === email);
        if (userExists) {
          setError('An account with this email already exists.');
          setIsLoading(false);
          return;
        }

        // Save new user
        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password,
            role,
            ward: role === 'citizen' ? PANCHAYAT_WARDS.find(w => w.id === ward)?.name || ward : null,
            wardId: role === 'citizen' ? ward : null
          };
        users.push(newUser);
        localStorage.setItem('ecoflow_users', JSON.stringify(users));
        
        setSuccess('Account created successfully! You can now sign in.');
        setIsLoading(false);
        setIsRegister(false); // Switch to login view
        
      } else {
        // --- LOGIN LOGIC ---
        const user = users.find((u: any) => u.email === email && u.password === password);
        
        if (!user) {
          setError('Invalid email or password. Please try again or register.');
          setIsLoading(false);
          return;
        }

        if (user.role !== role) {
          setError(`This account is registered as a ${user.role}, but you selected ${role}.`);
          setIsLoading(false);
          return;
        }

        // Login successful
        setSuccess('Login successful! Redirecting...');
        
        // Save logged in user session
        localStorage.setItem('ecoflow_session', JSON.stringify(user));

        setTimeout(() => {
          if (role === 'citizen') router.push('/citizen');
          else if (role === 'driver') router.push('/driver');
          else if (role === 'admin') router.push('/admin');
        }, 800);
      }
    }, 800);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100 flex items-center justify-center p-4 overflow-hidden relative">
      
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] bg-emerald-300/30 rounded-full blur-3xl mix-blend-multiply animate-pulse" style={{ animationDuration: '8s' }}></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-teal-300/30 rounded-full blur-3xl mix-blend-multiply animate-pulse" style={{ animationDuration: '10s', animationDelay: '2s' }}></div>

      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white/40 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/60 z-10 transition-all duration-500">
        
        {/* Left Side: Branding / Info */}
        <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-emerald-600 to-teal-700 text-white relative overflow-hidden transition-all duration-500">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                <Leaf className="w-8 h-8 text-emerald-100" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">EcoFlow AI</h1>
            </div>
            <h2 className="text-4xl font-extrabold leading-tight mb-4">Intelligent<br/>Waste<br/>Management.</h2>
            <p className="text-emerald-50 text-lg opacity-90">
              Join the revolution in creating a cleaner, greener Kerala. Smart tracking, AI analysis, and optimized collection.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-4 text-sm font-medium text-emerald-100/80">
            <span>Powered by Llama 4 Vision</span>
            <span className="w-1.5 h-1.5 bg-emerald-300 rounded-full"></span>
            <span>Made for Kerala</span>
          </div>
        </div>

        {/* Right Side: Auth Form */}
        <div className="p-8 md:p-12 flex flex-col justify-center relative">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-800">
              {isRegister ? 'Create an Account' : 'Welcome Back'}
            </h2>
            <p className="text-slate-500 mt-2">
              {isRegister ? 'Register to join the EcoFlow network' : 'Sign in to your EcoFlow account'}
            </p>
          </div>

          {/* Error and Success Messages */}
          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl flex items-center gap-2 text-sm font-medium animate-in fade-in zoom-in duration-300">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-6 p-3 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-xl flex items-center gap-2 text-sm font-medium animate-in fade-in zoom-in duration-300">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <p>{success}</p>
            </div>
          )}

          {/* Role Selector Tabs */}
          <div className="flex bg-slate-100/80 p-1.5 rounded-2xl mb-8 relative">
            <div 
              className={`absolute top-1.5 bottom-1.5 bg-white rounded-xl shadow-sm transition-all duration-300 ease-out`}
              style={{
                width: 'calc(33.333% - 4px)',
                left: role === 'citizen' ? '4px' : role === 'driver' ? 'calc(33.333% + 2px)' : 'calc(66.666%)',
              }}
            />
            <button 
              type="button"
              onClick={() => setRole('citizen')}
              className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 text-xs font-semibold rounded-xl relative z-10 transition-colors ${role === 'citizen' ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <User className="w-5 h-5" />
              Citizen
            </button>
            <button 
              type="button"
              onClick={() => setRole('driver')}
              className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 text-xs font-semibold rounded-xl relative z-10 transition-colors ${role === 'driver' ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Truck className="w-5 h-5" />
              HKS Member
            </button>
            <button 
              type="button"
              onClick={() => setRole('admin')}
              className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 text-xs font-semibold rounded-xl relative z-10 transition-colors ${role === 'admin' ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <ShieldCheck className="w-5 h-5" />
              Admin
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div className="space-y-4 animate-in slide-in-from-top-4 fade-in duration-300">
                <label className="text-sm font-semibold text-slate-700 ml-1">Full Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-emerald-400" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-emerald-100 rounded-xl bg-white/50 text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                      placeholder="Full Name"
                    />
                  </div>

                  {role === 'citizen' && (
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Map className="h-5 w-5 text-emerald-400" />
                      </div>
                      <select
                        required
                        value={ward}
                        onChange={(e) => setWard(e.target.value)}
                        className="block w-full pl-10 pr-3 py-3 border border-emerald-100 rounded-xl bg-white/50 text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors appearance-none"
                      >
                        {PANCHAYAT_WARDS.map(w => (
                          <option key={w.id} value={w.id}>Ward {w.id} - {w.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700 ml-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all placeholder:text-slate-400 font-medium text-slate-700"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center ml-1">
                <label className="text-sm font-semibold text-slate-700">Password</label>
                {!isRegister && (
                  <a href="#" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors">Forgot password?</a>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/60 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all placeholder:text-slate-400 font-medium text-slate-700"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold py-3.5 px-6 rounded-xl shadow-lg shadow-emerald-200 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed group"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isRegister ? 'Sign Up' : 'Sign In'}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-8 font-medium">
            {isRegister ? "Already have an account? " : "Don't have an account? "}
            <button 
              type="button"
              onClick={() => setIsRegister(!isRegister)} 
              className="text-emerald-600 hover:text-emerald-700 hover:underline font-semibold"
            >
              {isRegister ? 'Sign in' : 'Register now'}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
