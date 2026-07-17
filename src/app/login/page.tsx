"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Leaf,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Map,
  Globe,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const PANCHAYAT_WARDS = [
    { id: "1", name: "Market Area" },
    { id: "2", name: "Temple Road" },
    { id: "3", name: "Hospital Junction" },
    { id: "4", name: "School Ward" },
    { id: "5", name: "River Side" },
  ];

  // UI & Localization States
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<"citizen" | "driver" | "admin">("citizen"); // admin tab hidden from UI
  const [isLoading, setIsLoading] = useState(false);
  const [lang, setLang] = useState<"en" | "ml">("en");

  // Form States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [municipalId, setMunicipalId] = useState("");
  const [ward, setWard] = useState(PANCHAYAT_WARDS[0].id);
  const [wardNumber, setWardNumber] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [address, setAddress] = useState("");

  // Feedback States
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Auto-detect role query param from landing page
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const roleParam = params.get("role");
      if (
        roleParam === "citizen" ||
        roleParam === "driver" ||
        roleParam === "admin"
      ) {
        setRole(roleParam);
      }
    }
  }, []);

  // Clear messages when switching modes
  useEffect(() => {
    setError("");
    setSuccess("");
    setEmail("");
    setPassword("");
    setName("");
    setMunicipalId("");
    setWardNumber("");
    setHouseNumber("");
    setAddress("");
  }, [isRegister, role]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    setTimeout(() => {
      const usersStr = localStorage.getItem("ecoflow_users");
      const users = usersStr ? JSON.parse(usersStr) : [];

      if (isRegister) {
        const userExists = users.some((u: any) => u.email === email);
        if (userExists) {
          setError(
            lang === "en"
              ? "An account with this email already exists."
              : "ഈ ഇമെയിൽ വിലാസത്തിൽ ഇതിനകം ഒരു അക്കൗണ്ട് നിലവിലുണ്ട്."
          );
          setIsLoading(false);
          return;
        }

        const newUser = {
          id: Date.now().toString(),
          name,
          email,
          password,
          role,
          municipalId: role !== "citizen" ? municipalId : null,
          ward:
            role === "citizen"
              ? PANCHAYAT_WARDS.find((w) => w.id === ward)?.name || ward
              : null,
          wardId: role === "citizen" ? ward : null,
          wardNumber: role === "citizen" ? wardNumber : null,
          houseNumber: role === "citizen" ? houseNumber : null,
          address: role === "citizen" ? address : null,
        };
        users.push(newUser);
        localStorage.setItem("ecoflow_users", JSON.stringify(users));

        setSuccess(
          lang === "en"
            ? "Account created successfully! You can now sign in."
            : "അക്കൗണ്ട് വിജയകരമായി സൃഷ്ടിച്ചു! നിങ്ങൾക്ക് ഇപ്പോൾ ലോഗിൻ ചെയ്യാം."
        );
        setIsLoading(false);
        setIsRegister(false);
      } else {
        const user = users.find(
          (u: any) => u.email === email && u.password === password
        );

        if (!user) {
          setError(
            lang === "en"
              ? "Invalid email or password. Please register if you do not have an account."
              : "തെറ്റായ ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ്. അക്കൗണ്ട് ഇല്ലെങ്കിൽ രജിസ്റ്റർ ചെയ്യുക."
          );
          setIsLoading(false);
          return;
        }

        if (user.role !== role) {
          setError(
            lang === "en"
              ? `This account is registered as a ${user.role}, but you selected ${role}.`
              : `ഈ അക്കൗണ്ട് ${user.role} ആയിട്ടാണ് രജിസ്റ്റർ ചെയ്തിരിക്കുന്നത്, എന്നാൽ നിങ്ങൾ ${role} ആണ് തിരഞ്ഞെടുത്തത്.`
          );
          setIsLoading(false);
          return;
        }

        setSuccess(
          lang === "en"
            ? "Login successful! Redirecting..."
            : "ലോഗിൻ വിജയകരമായി! റീഡയറക്ട് ചെയ്യുന്നു..."
        );
        localStorage.setItem(`ecoflow_session_${role}`, JSON.stringify(user));

        setTimeout(() => {
          if (role === "citizen") router.push("/citizen");
          else if (role === "driver") router.push("/driver");
          else if (role === "admin") router.push("/admin");
        }, 800);
      }
    }, 800);
  };

  // Translations
  const t = {
    welcome: lang === "en" ? "Welcome Back" : "സ്വാഗതം",
    subtitle:
      lang === "en"
        ? "Sign in to manage your contributions."
        : "നിങ്ങളുടെ സേവനങ്ങൾ കൈകാര്യം ചെയ്യാൻ പ്രവേശിക്കുക.",
    email: lang === "en" ? "Email Address" : "ഇമെയിൽ വിലാസം",
    password: lang === "en" ? "Password" : "പാസ്‌വേഡ്",
    municipalId:
      lang === "en"
        ? "Municipal ID (Optional)"
        : "മുനിസിപ്പൽ ഐഡി (ഓപ്ഷണൽ)",
    forgot: lang === "en" ? "Forgot Password?" : "പാസ്‌വേഡ് മറന്നുപോയോ?",
    signIn: lang === "en" ? "Sign In" : "പ്രവേശിക്കുക",
    signUp: lang === "en" ? "Sign Up" : "രജിസ്റ്റർ ചെയ്യുക",
    registerDesc:
      lang === "en"
        ? "Register to join the EcoFlow network"
        : "ഇക്കോഫ്ലോ നെറ്റ്‌വർക്കിൽ ചേരാൻ രജിസ്റ്റർ ചെയ്യുക",
    createAccount:
      lang === "en" ? "Create an Account" : "ഒരു അക്കൗണ്ട് സൃഷ്ടിക്കുക",
    fullName: lang === "en" ? "Full Name" : "പൂർണ്ണമായ പേര്",
    noAccount: lang === "en" ? "Don't have an account? " : "അക്കൗണ്ട് ഇല്ലേ? ",
    hasAccount:
      lang === "en"
        ? "Already have an account? "
        : "ഇതിനകം അക്കൗണ്ട് ഉണ്ടോ? ",
    registerNow:
      lang === "en" ? "Register now" : "ഇപ്പോൾ രജിസ്റ്റർ ചെയ്യുക",
    signInNow: lang === "en" ? "Sign in" : "പ്രവേശിക്കുക",
  };

  return (
    <main className="min-h-screen grid grid-cols-1 md:grid-cols-2 font-sans bg-[#F6F5EF] text-[#0F172A]">
      {/* ───── Left Column: Dark Green Branding ───── */}
      <div className="hidden md:flex flex-col justify-between p-16 hero-gradient text-white relative overflow-hidden">
        {/* Decorative radial */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-950/30 via-transparent to-transparent opacity-60 pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="bg-white/10 p-2.5 rounded-2xl border border-white/10">
            <Leaf className="w-7 h-7 text-emerald-400" />
          </div>
          <span className="text-2xl font-bold tracking-tight">EcoFlow AI</span>
        </div>

        {/* Recycling Cycle Illustration */}
        <div className="flex justify-center items-center relative my-12 z-10">
          <div className="relative w-72 h-72 flex items-center justify-center">
            {/* Outer circle path */}
            <svg
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 288 288"
              fill="none"
            >
              {/* Circular arrows */}
              <path
                d="M144 28 C200 28, 260 80, 260 144"
                stroke="rgba(167,243,208,0.3)"
                strokeWidth="2"
                fill="none"
                markerEnd="url(#arrowhead)"
              />
              <path
                d="M260 144 C260 208, 208 260, 144 260"
                stroke="rgba(167,243,208,0.3)"
                strokeWidth="2"
                fill="none"
                markerEnd="url(#arrowhead)"
              />
              <path
                d="M144 260 C80 260, 28 208, 28 144"
                stroke="rgba(167,243,208,0.3)"
                strokeWidth="2"
                fill="none"
                markerEnd="url(#arrowhead)"
              />
              <path
                d="M28 144 C28 80, 80 28, 144 28"
                stroke="rgba(167,243,208,0.3)"
                strokeWidth="2"
                fill="none"
                markerEnd="url(#arrowhead)"
              />
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="8"
                  markerHeight="6"
                  refX="8"
                  refY="3"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 8 3, 0 6"
                    fill="rgba(167,243,208,0.4)"
                  />
                </marker>
              </defs>
            </svg>

            {/* Center recycling icon */}
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm flex items-center justify-center z-10">
              <svg
                width="40"
                height="40"
                viewBox="0 0 40 40"
                fill="none"
                className="text-emerald-400"
              >
                <path
                  d="M20 4L26 14H14L20 4Z"
                  fill="currentColor"
                  opacity="0.8"
                />
                <path
                  d="M8 28L14 18L20 28H8Z"
                  fill="currentColor"
                  opacity="0.6"
                />
                <path
                  d="M32 28H20L26 18L32 28Z"
                  fill="currentColor"
                  opacity="0.7"
                />
              </svg>
            </div>

            {/* Orbiting waste items */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <div className="bg-emerald-600 p-3 rounded-xl shadow-lg shadow-emerald-950/40">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3" />
                </svg>
              </div>
            </div>

            <div className="absolute bottom-2 left-6 flex flex-col items-center">
              <div className="bg-emerald-500 p-3 rounded-xl shadow-lg shadow-emerald-950/40">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                </svg>
              </div>
            </div>

            <div className="absolute bottom-2 right-6 flex flex-col items-center">
              <div className="bg-emerald-700 p-3 rounded-xl shadow-lg shadow-emerald-950/40">
                <Leaf className="w-6 h-6 text-white" />
              </div>
            </div>

            <div className="absolute top-1/2 -translate-y-1/2 right-0 flex flex-col items-center">
              <div className="bg-teal-600 p-3 rounded-xl shadow-lg shadow-emerald-950/40">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M14 18V6a2 2 0 00-2-2H5a2 2 0 00-2 2v11a1 1 0 001 1h2" />
                  <path d="M15 18H9" />
                  <path d="M19 18h2a1 1 0 001-1v-3.65a1 1 0 00-.22-.624l-3.48-4.35A1 1 0 0017.52 8H14" />
                  <circle cx="17" cy="18" r="2" />
                  <circle cx="7" cy="18" r="2" />
                </svg>
              </div>
            </div>

            <div className="absolute top-1/2 -translate-y-1/2 left-0 flex flex-col items-center">
              <div className="bg-green-600 p-3 rounded-xl shadow-lg shadow-emerald-950/40">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />
                  <path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Branding Slogan */}
        <div className="relative z-10 max-w-sm">
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight mb-3">
            EcoFlow AI
          </h2>
          <p className="text-emerald-100/80 font-semibold mb-2 text-lg">
            Driving Kerala&apos;s Sustainable Future.
          </p>
          <p className="text-sm text-emerald-200/50 leading-relaxed">
            Your premium gateway to a cleaner Kerala. Empowering communities
            with intelligent waste management solutions for a greener tomorrow.
            Join the movement.
          </p>
        </div>
      </div>

      {/* ───── Right Column: Warm Cream Form ───── */}
      <div className="flex flex-col justify-between p-8 md:p-16 lg:p-20 relative">
        <div className="my-auto max-w-md w-full mx-auto">
          {/* Role Switcher — Beige container matching Stitch */}
          <div className="flex bg-[#EAE8E2] p-1.5 rounded-full mb-10 border border-slate-200/50">
            <button
              type="button"
              onClick={() => setRole("citizen")}
              className={`flex-1 py-3 text-sm font-semibold rounded-full transition-all ${
                role === "citizen"
                  ? "bg-[#10B981] text-white shadow-md"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Citizen
            </button>
            <button
              type="button"
              onClick={() => setRole("driver")}
              className={`flex-1 py-3 text-sm font-semibold rounded-full transition-all ${
                role === "driver"
                  ? "bg-[#10B981] text-white shadow-md"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              HKS
            </button>
            {role === "admin" && (
              <button
                type="button"
                className="flex-1 py-3 text-sm font-semibold rounded-full transition-all bg-[#10B981] text-white shadow-md"
              >
                Admin
              </button>
            )}
          </div>

          {/* Heading */}
          <div className="mb-8 text-left">
            <h1 className="text-3xl font-extrabold tracking-tight mb-2">
              {isRegister ? t.createAccount : t.welcome}
            </h1>
            <p className="text-sm font-medium text-[#64748B]">
              {isRegister ? t.registerDesc : t.subtitle}
            </p>
          </div>

          {/* Error and Success Alerts */}
          {error && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-600 rounded-2xl flex items-start gap-3 text-sm font-semibold">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-2xl flex items-start gap-3 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p>{success}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div className="space-y-5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800"
                  placeholder={t.fullName}
                />

                {role === "citizen" && (
                  <div className="space-y-4">
                    {/* Ward Number */}
                    <input
                      type="text"
                      required
                      value={wardNumber}
                      onChange={(e) => setWardNumber(e.target.value)}
                      className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800"
                      placeholder={lang === "en" ? "Ward Number" : "വാർഡ് നമ്പർ"}
                    />
                    {/* Ward Name dropdown */}
                    <div className="relative">
                      <select
                        required
                        value={ward}
                        onChange={(e) => setWard(e.target.value)}
                        className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all text-sm text-slate-800 appearance-none"
                      >
                        {PANCHAYAT_WARDS.map((w) => (
                          <option key={w.id} value={w.id}>
                            {lang === "en" ? `Ward ${w.id} - ${w.name}` : `വാർഡ് ${w.id} - ${w.name}`}
                          </option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                        <Map className="w-5 h-5" />
                      </div>
                    </div>
                    {/* House Number */}
                    <input
                      type="text"
                      required
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800"
                      placeholder={lang === "en" ? "House Number" : "വീട്ടു നമ്പർ"}
                    />
                    {/* Address */}
                    <textarea
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      rows={2}
                      className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800 resize-none"
                      placeholder={lang === "en" ? "Address" : "വിലാസം"}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Email */}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800"
              placeholder={t.email}
            />

            {/* Password */}
            <div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800"
                placeholder={t.password}
              />
              {!isRegister && (
                <div className="text-right mt-2">
                  <a
                    href="#"
                    className="text-xs font-semibold text-[#047857] hover:text-emerald-600 transition-colors"
                  >
                    {t.forgot}
                  </a>
                </div>
              )}
            </div>

            {/* Municipal ID */}
            {!isRegister && role !== "citizen" && (
              <input
                type="text"
                value={municipalId}
                onChange={(e) => setMunicipalId(e.target.value)}
                className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#10B981] focus:border-transparent outline-none transition-all placeholder:text-[#94A3B8] text-sm text-slate-800"
                placeholder={t.municipalId}
              />
            )}

            {/* Submit Button — Gradient green matching Stitch */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 flex items-center justify-center gap-2 btn-gradient hover:opacity-90 text-white font-semibold py-4 px-6 rounded-2xl shadow-xl shadow-emerald-900/10 transition-all active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed group text-sm tracking-wide"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isRegister ? t.signUp : t.signIn}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Toggle register / sign in link */}
          <p className="text-center text-sm text-slate-500 mt-6 font-medium">
            {isRegister ? t.hasAccount : t.noAccount}
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-[#047857] hover:text-emerald-600 hover:underline font-bold ml-1"
            >
              {isRegister ? t.signInNow : t.registerNow}
            </button>
          </p>
        </div>

        {/* Bottom Language Selector */}
        <div className="mt-8 flex justify-center">
          <div className="bg-[#EAE8E2] p-1 rounded-full flex gap-1 border border-slate-200/50 items-center">
            <Globe className="w-4 h-4 text-slate-400 ml-2" />
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                lang === "en"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("ml")}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                lang === "ml"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              മലയാളം
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
