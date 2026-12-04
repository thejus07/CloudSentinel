import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Logo } from "../components/Logo";

export const LoginPage: React.FC = () => {
  const { user, loading: authLoading, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  if (!authLoading && user?.authenticated) {
    return <Navigate to="/overview" replace />;
  }

  const validate = () => {
    const errors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      errors.username = "Administrator username is required.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(username.trim(), password, rememberMe);
      showToast("Welcome back, Admin. Session established.", "success");
      navigate("/overview", { replace: true });
    } catch (err: any) {
      setServerError(
        err?.message || "Invalid administrator credentials. Please verify your username and password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#080B14] text-white flex items-center justify-center px-4 py-10">
      {/* Subtle animated gradient backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(100, 140, 255, 0.16), transparent 45%), radial-gradient(circle at 80% 75%, rgba(146, 117, 255, 0.18), transparent 48%), linear-gradient(160deg, #080B14 0%, #0D1326 55%, #090D1A 100%)",
        }}
      />

      {/* Floating 3D-style Apple-inspired glass spheres */}
      <div className="pointer-events-none relative w-full max-w-md">
        <div
          aria-hidden="true"
          className="animate-float-slow absolute -top-20 -right-12 w-48 h-48 rounded-full opacity-90"
          style={{
            background:
              "radial-gradient(circle at 32% 30%, #93C5FD 0%, #648CFF 45%, #1E3A8A 100%)",
            boxShadow: "0 24px 70px rgba(100, 140, 255, 0.35)",
          }}
        />
        <div
          aria-hidden="true"
          className="animate-float-reverse absolute top-28 -left-16 w-36 h-36 rounded-full opacity-85"
          style={{
            background:
              "radial-gradient(circle at 30% 28%, #E9D5FF 0%, #9275FF 50%, #4C1D95 100%)",
            boxShadow: "0 20px 60px rgba(146, 117, 255, 0.35)",
          }}
        />
        <div
          aria-hidden="true"
          className="animate-float-slow absolute -bottom-16 left-6 w-40 h-40 rounded-full opacity-80"
          style={{
            background:
              "radial-gradient(circle at 35% 30%, #7DD3FC 0%, #3B82F6 52%, #172554 100%)",
            boxShadow: "0 24px 64px rgba(59, 130, 246, 0.3)",
          }}
        />
        <div
          aria-hidden="true"
          className="animate-float-reverse absolute -bottom-8 -right-10 w-36 h-36 rounded-full opacity-80"
          style={{
            background:
              "radial-gradient(circle at 30% 30%, #C4B5FD 0%, #7C3AED 55%, #2E1065 100%)",
            boxShadow: "0 20px 56px rgba(124, 58, 237, 0.32)",
          }}
        />

        {/* Centered Frosted-Glass Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto relative z-10 rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-7 sm:p-9 shadow-[0_24px_80px_rgba(2,6,23,0.75)]"
        >
          <div className="flex flex-col items-center text-center mb-7">
            <Logo size="lg" showSubtitle />
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-white">
              Administrator Sign In
            </h1>
            <p className="mt-1.5 text-sm text-slate-300/80">
              Restricted single-admin access to CloudSentinel SRE
            </p>
          </div>

          {serverError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
              <span>{serverError}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Username */}
            <div>
              <label
                htmlFor="cs-username"
                className="block text-xs font-medium uppercase tracking-wider text-slate-300/80 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="cs-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: undefined }));
                  }}
                  placeholder="Enter admin username"
                  aria-invalid={Boolean(fieldErrors.username)}
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.08] pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-400/70 focus:outline-none focus:ring-2 focus:ring-[#648CFF]/70 focus:border-[#648CFF]/70 transition-all"
                />
              </div>
              {fieldErrors.username && (
                <p className="mt-1.5 text-xs text-rose-300">{fieldErrors.username}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="cs-password"
                className="block text-xs font-medium uppercase tracking-wider text-slate-300/80 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="cs-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Enter password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.08] pl-10 pr-11 py-3 text-sm text-white placeholder:text-slate-400/70 focus:outline-none focus:ring-2 focus:ring-[#648CFF]/70 focus:border-[#648CFF]/70 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-rose-300">{fieldErrors.password}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-white/25 bg-white/10 text-[#648CFF] focus:ring-[#648CFF]/60 focus:ring-offset-0"
                />
                <span>Remember this session (7 days)</span>
              </label>
            </div>

            {/* Animated Login Button */}
            <motion.button
              whileHover={{ scale: submitting ? 1 : 1.01 }}
              whileTap={{ scale: submitting ? 1 : 0.985 }}
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-2xl bg-gradient-to-r from-[#648CFF] to-[#9275FF] py-3.5 px-5 text-sm font-semibold text-white shadow-lg shadow-[#648CFF]/30 hover:shadow-[#648CFF]/45 disabled:opacity-70 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to CloudSentinel</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-[#648CFF]" />
            <span>HTTP-only signed session · Exclusive Admin Access</span>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-center text-xs text-slate-300/85">
            <span className="text-slate-400">Hint — Username: </span>
            <code className="font-mono font-medium text-white">Admin</code>
            <span className="mx-2 text-slate-500">·</span>
            <span className="text-slate-400">Password: </span>
            <code className="font-mono font-medium text-white">Hello@123</code>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
