import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Sun, Moon, AlertCircle, CheckCircle2, ArrowRight, ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]{5,}\.com$/i;

export default function SignupPage() {
  const [isLogin, setIsLogin] = useState(false);
  
  // Sign Up State
  const [name, setName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [signupError, setSignupError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);

  // Login State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginEmailTouched, setLoginEmailTouched] = useState(false);

  const { signup, login } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  // Validation
  const isSignupEmailValid = EMAIL_REGEX.test(signupEmail);
  const isNameValid = name.length >= 2 && name.length <= 50;
  const showSignupEmailError = emailTouched && signupEmail.length > 0 && !isSignupEmailValid;
  const showNameError = nameTouched && name.length > 0 && !isNameValid;

  const isLoginEmailValid = EMAIL_REGEX.test(loginEmail);
  const showLoginEmailError = loginEmailTouched && loginEmail.length > 0 && !isLoginEmailValid;

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError("");
    if (!name.trim() || !signupEmail.trim() || !signupPassword.trim()) {
      setSignupError("Please fill in all fields");
      return;
    }
    if (!isNameValid) {
      setSignupError("Name must be between 2 and 50 characters");
      return;
    }
    if (!isSignupEmailValid) {
      setSignupError("Please enter a valid email address");
      return;
    }
    if (signupPassword.length < 6) {
      setSignupError("Password must be at least 6 characters");
      return;
    }
    try {
      await signup(name, signupEmail, signupPassword);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || "Registration failed. Please try again.";
      setSignupError(errorMessage);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please fill in all fields");
      return;
    }
    if (!isLoginEmailValid) {
      setLoginError("Please enter a valid email address");
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError("Password must be at least 6 characters");
      return;
    }
    try {
      await login(loginEmail, loginPassword);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || "Invalid email or password";
      setLoginError(errorMessage);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden relative">
      <button
        onClick={toggleTheme}
        className="fixed top-6 right-6 p-3 rounded-2xl bg-white dark:bg-gray-800 shadow-xl hover:scale-110 md:hover:scale-110 active:scale-95 transition-all z-[100] border-2 border-blue-500/20 dark:border-blue-400/20 group"
        aria-label="Toggle theme"
      >
        {isDark ? (
          <Sun size={20} className="text-yellow-500 group-hover:rotate-45 transition-transform" />
        ) : (
          <Moon size={20} className="text-blue-600 group-hover:-rotate-12 transition-transform" />
        )}
      </button>

      <div className="relative w-full max-w-[1050px] h-auto lg:h-[min(720px,90vh)] bg-white dark:bg-gray-950 rounded-[2.5rem] lg:rounded-[4rem] shadow-[0_50px_100px_rgba(0,0,0,0.15)] flex flex-col lg:flex-row overflow-hidden border border-gray-100 dark:border-gray-800 my-auto">
        
        {/* Sliding Overlay Panel */}
        <motion.div 
          animate={{ x: isLogin ? "100%" : "0%" }}
          transition={{ type: "spring", stiffness: 100, damping: 20 }}
          className="absolute top-0 left-0 w-1/2 h-full bg-blue-600 dark:bg-indigo-950 z-40 hidden lg:flex flex-col items-center justify-center py-16 px-10 overflow-hidden text-center"
        >
          {/* Background Illustration */}
          <img 
            src="/images/auth-bg.jpg" 
            alt="Background" 
            className="absolute inset-0 w-full h-full object-cover z-0"
          />
          
          {/* Enhanced Overlays for Readability against the bright image */}
          <div className="absolute inset-0 bg-indigo-950/70 dark:bg-indigo-950/80 z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-indigo-950 via-transparent to-indigo-950/40 z-10" />

          {/* Animated Background Elements */}
          <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-white/10 dark:bg-blue-500/10 rounded-full blur-3xl z-20" />
          <div className="absolute bottom-[0%] right-[-10%] w-80 h-80 bg-blue-400/10 dark:bg-indigo-500/10 rounded-full blur-3xl opacity-50 z-20" />

          <AnimatePresence mode="wait">
            {!isLogin ? (
              <motion.div
                key="welcome-signup"
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                className="relative z-50 space-y-4 lg:space-y-6"
              >
                <Link to="/" className="inline-flex flex-col items-center gap-2 mb-2 group">
                  <div className="w-12 h-12 bg-white flex items-center justify-center rounded-2xl shadow-[0_15px_30px_rgba(255,255,255,0.2)] group-hover:scale-105 transition-transform">
                    <img src="/logo.png" alt="Logo" className="w-7 h-7 object-contain" />
                  </div>
                  <span className="text-2xl font-black text-white tracking-widest uppercase brand-font">StudySphere</span>
                </Link>
                <div className="space-y-2">
                  <h2 className="text-3xl xl:text-5xl font-black text-white leading-tight">Master Your Future with <span className="text-blue-300 dark:text-blue-400 italic underline underline-offset-8 decoration-white/20">AI</span></h2>
                  <p className="text-blue-100 font-bold text-sm tracking-wide uppercase opacity-80">Redefine your learning path</p>
                </div>
                <p className="text-white/90 dark:text-gray-300 text-base font-medium max-w-[300px] mx-auto leading-relaxed">
                  Join the most advanced AI-powered platform designed for academic excellence and beyond.
                </p>
                
                <div className="pt-8">
                  <p className="text-white/70 font-bold mb-4 text-xs uppercase tracking-[0.3em]">Already part of our sphere?</p>
                  <button 
                    onClick={() => setIsLogin(true)}
                    className="px-12 py-4 h-14 flex items-center justify-center mx-auto rounded-full bg-white text-blue-600 font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:shadow-white/20 hover:-translate-y-1 transition-all active:scale-95"
                  >
                    Go to Login
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="welcome-login"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="relative z-50 space-y-4 lg:space-y-6"
              >
                <Link to="/" className="inline-flex flex-col items-center gap-2 mb-2 group">
                  <div className="w-12 h-12 bg-white flex items-center justify-center rounded-2xl shadow-[0_15px_30px_rgba(255,255,255,0.2)] group-hover:scale-105 transition-transform">
                    <img src="/logo.png" alt="Logo" className="w-7 h-7 object-contain" />
                  </div>
                  <span className="text-2xl font-black text-white tracking-widest uppercase brand-font">StudySphere</span>
                </Link>
                <div className="space-y-2">
                  <h2 className="text-3xl xl:text-5xl font-black text-white leading-tight uppercase tracking-tight">Gateway to <span className="text-blue-300 dark:text-blue-400 italic underline underline-offset-8 decoration-white/20">Excellence</span></h2>
                  <p className="text-blue-100 font-bold text-sm tracking-wide uppercase opacity-80">Your AI-powered journey continues</p>
                </div>
                <p className="text-white/90 dark:text-gray-300 text-base font-medium max-w-[300px] mx-auto leading-relaxed">
                  Sign in to access your personalized learning environment and take the next step toward mastery.
                </p>
                
                <div className="pt-8">
                  <p className="text-white/70 font-bold mb-4 text-xs uppercase tracking-[0.3em]">New to our Sphere?</p>
                  <button 
                    onClick={() => setIsLogin(false)}
                    className="px-12 py-4 h-14 flex items-center justify-center mx-auto rounded-full bg-white text-blue-600 font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:shadow-white/20 hover:-translate-y-1 transition-all active:scale-95"
                  >
                    Create Account
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Forms Container */}
        <div className="flex-1 flex w-full h-full relative overflow-hidden">
          
          {/* Sign Up Form Section */}
          <div className={`w-full lg:w-1/2 h-full bg-white dark:bg-gray-950 flex flex-col items-center justify-center p-8 lg:p-10 transition-all duration-700 overflow-y-auto ${isLogin ? "opacity-0 invisible pointer-events-none lg:translate-x-full" : "opacity-100 visible lg:translate-x-full"}`}>
            <motion.div 
              initial={false}
              animate={{ opacity: isLogin ? 0 : 1, y: isLogin ? 15 : 0 }}
              className="w-full max-w-[340px] space-y-4"
            >
              <div className="space-y-1">
                <h1 className="text-3xl xl:text-4xl font-black text-gray-900 dark:text-white tracking-tight">Join Sphere</h1>
                <p className="text-gray-500 dark:text-gray-400 font-bold text-sm tracking-wide">Start your AI learning journey today</p>
              </div>

              <form onSubmit={handleSignup} className="space-y-5">
                {signupError && (
                  <div className="bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 p-3 rounded-xl border border-rose-100 dark:border-rose-900/50 flex items-center gap-3 text-xs font-bold leading-tight">
                    <AlertCircle size={14} /> {signupError}
                  </div>
                )}

                <div className="space-y-1 group">
                  <label className="text-[10px] uppercase tracking-[0.2em] font-black text-gray-900 dark:text-gray-100 group-focus-within:text-blue-600 transition-colors">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setNameTouched(true)}
                    placeholder="e.g. Alex Johnson"
                    className={`w-full bg-transparent border-b-2 py-2.5 text-gray-900 dark:text-white focus:outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600 font-bold text-base ${showNameError ? "border-rose-400" : "border-gray-100 dark:border-gray-800 focus:border-blue-600"}`}
                  />
                </div>

                <div className="space-y-1 group">
                  <label className="text-[10px] uppercase tracking-[0.2em] font-black text-gray-900 dark:text-gray-100 group-focus-within:text-blue-600 transition-colors">Email Address</label>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="alex@gmail.com"
                    className={`w-full bg-transparent border-b-2 py-2.5 text-gray-900 dark:text-white focus:outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600 font-bold text-base ${showSignupEmailError ? "border-rose-400" : "border-gray-100 dark:border-gray-800 focus:border-blue-600"}`}
                  />
                </div>

                <div className="space-y-1 group">
                  <label className="text-[10px] uppercase tracking-[0.2em] font-black text-gray-900 dark:text-gray-100 group-focus-within:text-blue-600 transition-colors">Security Password</label>
                  <div className="relative">
                    <input
                      type={showSignupPw ? "text" : "password"}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent border-b-2 border-gray-100 dark:border-gray-800 focus:border-blue-600 py-2.5 text-gray-900 dark:text-white focus:outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600 font-bold text-base"
                    />
                    <button type="button" onClick={() => setShowSignupPw(!showSignupPw)} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600"><Eye size={18} /></button>
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="group w-full h-14 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2 hover:shadow-[0_20px_40px_rgba(37,99,235,0.3)] hover:-translate-y-1 transition-all active:scale-95 overflow-hidden relative"
                >
                  <span className="relative z-10">Register Now</span>
                  <ArrowRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              </form>

              <button onClick={() => setIsLogin(true)} className="w-full lg:hidden py-4 text-blue-600 font-black text-xs uppercase tracking-widest text-center px-4">Already Enrolled? Sign In</button>
            </motion.div>
          </div>

          {/* Login Form Section */}
          <div className={`w-full lg:w-1/2 h-full bg-white dark:bg-gray-950 flex flex-col items-center justify-center p-8 lg:p-10 transition-all duration-700 absolute lg:relative overflow-y-auto ${!isLogin ? "opacity-0 invisible pointer-events-none lg:-translate-x-full" : "opacity-100 visible lg:-translate-x-full"}`}>
            <motion.div 
              initial={false}
              animate={{ opacity: isLogin ? 1 : 0, y: isLogin ? 0 : 15 }}
              className="w-full max-w-[340px] space-y-4"
            >
              <div className="space-y-1">
                <h1 className="text-3xl xl:text-4xl font-black text-gray-900 dark:text-white tracking-tight">Login Now</h1>
                <p className="text-gray-500 dark:text-gray-400 font-bold text-sm tracking-wide">Enter your credentials to continue</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                {loginError && (
                  <div className="bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 p-3 rounded-xl border border-rose-100 dark:border-rose-900/50 flex items-center gap-3 text-xs font-bold leading-tight">
                    <AlertCircle size={14} /> {loginError}
                  </div>
                )}

                <div className="space-y-1 group">
                  <label className="text-[10px] uppercase tracking-[0.2em] font-black text-gray-900 dark:text-gray-100 group-focus-within:text-blue-600 transition-colors">Email Address</label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    onBlur={() => setLoginEmailTouched(true)}
                    placeholder="alex@gmail.com"
                    className={`w-full bg-transparent border-b-2 py-2.5 text-gray-900 dark:text-white focus:outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600 font-bold text-base ${showLoginEmailError ? "border-rose-400" : "border-gray-100 dark:border-gray-800 focus:border-blue-600"}`}
                  />
                </div>

                <div className="space-y-1 group">
                  <label className="text-[10px] uppercase tracking-[0.2em] font-black text-gray-900 dark:text-gray-100 group-focus-within:text-blue-600 transition-colors">Password</label>
                  <div className="relative">
                    <input
                      type={showLoginPw ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent border-b-2 border-gray-100 dark:border-gray-800 focus:border-blue-600 py-2.5 text-gray-900 dark:text-white focus:outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600 font-bold text-base"
                    />
                    <button type="button" onClick={() => setShowLoginPw(!showLoginPw)} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600"><Eye size={18} /></button>
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="group w-full h-14 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2 hover:shadow-[0_20px_40px_rgba(37,99,235,0.3)] hover:-translate-y-1 transition-all active:scale-95 overflow-hidden relative"
                >
                  <span className="relative z-10">Sign In</span>
                  <ArrowRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              </form>

              <button onClick={() => setIsLogin(false)} className="w-full lg:hidden py-4 text-blue-600 font-black text-xs uppercase tracking-widest">New here? Create Account</button>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
