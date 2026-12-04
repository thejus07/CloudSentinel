import React, { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Moon,
  Server,
  Shield,
  Sun,
  Workflow,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { Logo } from "./Logo";

const NAV_ITEMS = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/infrastructure", label: "Infrastructure", icon: Server },
  { to: "/monitoring", label: "Monitoring", icon: Activity },
  { to: "/incidents", label: "Incidents", icon: AlertOctagon },
  { to: "/automation", label: "Automation", icon: Workflow },
  { to: "/reports", label: "Reports", icon: FileBarChart2 },
];

export const AppShell: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast("Signed out of CloudSentinel.", "info");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6FB] dark:bg-[#080B14] text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r glass-nav sticky top-0 h-screen transition-all duration-300 z-30 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/60 dark:border-white/10">
          {!collapsed ? <Logo size="sm" /> : <div className="mx-auto"><Logo size="sm" /></div>}
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Primary Sidebar" className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-[#648CFF]/20 to-[#9275FF]/15 text-[#648CFF] dark:text-white border border-[#648CFF]/30 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* System Health Mini Card */}
        {!collapsed && (
          <div className="p-3">
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                System Health
              </div>
              <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">99.97%</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Simulated 30d Availability
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 glass-nav border-b px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 lg:hidden">
            <Logo size="sm" />
          </div>

          {/* Desktop Top Nav Links */}
          <nav aria-label="Top Navigation" className="hidden xl:flex items-center gap-1">
            {NAV_ITEMS.map(({ to, label }) => {
              const active = location.pathname === to;
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#648CFF]/15 text-[#648CFF] dark:text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {label}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls: Telemetry Badge, Theme, Admin Profile, Logout */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-[#648CFF]/30 bg-[#648CFF]/10 text-[#648CFF]">
              <Cpu className="w-3.5 h-3.5" />
              Sample Telemetry
            </span>

            <button
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#648CFF] to-[#9275FF] flex items-center justify-center text-white text-xs font-semibold">
                A
              </div>
              <div className="hidden sm:block text-left leading-none">
                <div className="text-xs font-semibold">{user?.username ?? "Admin"}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Shield className="w-2.5 h-2.5 text-[#648CFF]" />
                  {user?.role ?? "Principal SRE"}
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile iPhone-Style Frosted Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-nav border-t px-2 py-1.5 flex items-center justify-around"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-2xl text-[10px] font-medium min-w-[52px] transition-colors ${
                isActive
                  ? "text-[#648CFF] bg-[#648CFF]/10"
                  : "text-slate-500 dark:text-slate-400"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span className="truncate max-w-[56px]">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
