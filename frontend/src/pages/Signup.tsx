import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Sun, Moon, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]{5,}\.com$/i;

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const { signup } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const isEmailValid = EMAIL_REGEX.test(email);
  const isNameValid = name.length >= 2 && name.length <= 50;
  const showEmailError = emailTouched && email.length > 0 && !isEmailValid;
  const showNameError = nameTouched && name.length > 0 && !isNameValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }
    if (!isNameValid) {
      setError("Name must be between 2 and 50 characters");
      return;
    }
    if (!isEmailValid) {
      setError("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    try {
      await signup(name, email, password);
    } catch {
      setError("Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background grid-pattern flex items-center justify-center p-6">
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors z-50"
        aria-label="Toggle theme"
      >
        {isDark ? (
          <Sun size={20} className="text-yellow-400" />
        ) : (
          <Moon size={20} className="text-slate-600" />
        )}
      </button>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <img src="/logo.png" alt="StudySphere" className="w-10 h-10" />
            <span className="font-bold text-2xl gradient-text">StudySphere</span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Create your account</h1>
          <p className="text-muted-foreground text-sm mt-1">Start your learning journey today</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-strong rounded-xl p-6 space-y-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2 flex items-center gap-2">
              <AlertCircle size={16} />{error}
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Name</label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setNameTouched(true)}
                className={`w-full px-4 py-2.5 rounded-lg bg-secondary border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 ${
                  showNameError 
                    ? "border-destructive focus:ring-destructive/50" 
                    : isNameValid && name.length > 0
                      ? "border-green-500 focus:ring-green-500/50"
                      : "border-border focus:ring-primary/50"
                }`}
                placeholder="Alex Chen"
              />
              {isNameValid && name.length > 0 && (
                <CheckCircle2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />
              )}
            </div>
            {showNameError && (
              <p className="text-xs text-destructive mt-1">Name must be between 2 and 50 characters</p>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                className={`w-full px-4 py-2.5 rounded-lg bg-secondary border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 ${
                  showEmailError 
                    ? "border-destructive focus:ring-destructive/50" 
                    : isEmailValid && email.length > 0
                      ? "border-green-500 focus:ring-green-500/50"
                      : "border-border focus:ring-primary/50"
                }`}
                placeholder="alex@example.com"
              />
              {isEmailValid && email.length > 0 && (
                <CheckCircle2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500" />
              )}
            </div>
            {showEmailError && (
              <p className="text-xs text-destructive mt-1">Enter valid email (e.g., name@gmail.com)</p>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            Create Account
          </button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline">Sign in</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
