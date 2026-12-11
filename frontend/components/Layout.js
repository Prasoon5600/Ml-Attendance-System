import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LayoutDashboard, 
  Camera, 
  Users, 
  ClipboardList, 
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Take Attendance", icon: Camera },
  { href: "/students", label: "Students", icon: Users },
  { href: "/history", label: "History", icon: ClipboardList },
];

export default function Layout({ children }) {
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const springConfig = { type: "spring", stiffness: 300, damping: 30 };

  return (
    <div className="flex h-screen bg-[#F1F5F9] font-sans text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isCollapsed ? 80 : 280 }}
        transition={springConfig}
        className="bg-white border-r border-slate-200 flex flex-col relative z-20"
      >
        {/* Floating Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-10 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-all z-50 shadow-sm"
        >
          <motion.div animate={{ rotate: isCollapsed ? 180 : 0 }}>
            <ChevronLeft size={14} />
          </motion.div>
        </button>

        {/* Branding Area */}
        <div className="h-20 flex items-center px-6">
          <div className="flex items-center gap-3 min-w-max">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-200 flex-shrink-0">
              <span className="text-lg">🎓</span>
            </div>
            <AnimatePresence>
              {!isCollapsed && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                >
                  <h1 className="text-base font-bold text-slate-800 tracking-tight leading-none">AttendAI</h1>
                  <p className="text-[10px] text-blue-600 font-bold tracking-wider">PORTAL</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 mt-4 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = router.pathname === href;
            return (
              <Link key={href} href={href}>
                <div className={`
                  relative flex items-center h-10 rounded-lg cursor-pointer group/item
                  transition-all duration-200
                  ${isActive 
                    ? "bg-blue-50 text-blue-700" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}
                `}>
                  {/* Active Indicator Bar */}
                  {isActive && (
                    <motion.div 
                      layoutId="activeBar"
                      className="absolute left-0 w-1 h-5 bg-blue-600 rounded-r-full"
                    />
                  )}

                  <div className="w-[54px] flex items-center justify-center flex-shrink-0">
                    <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />
                  </div>
                  
                  <AnimatePresence>
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="absolute left-12 whitespace-nowrap text-sm font-semibold"
                      >
                        {label}
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {isCollapsed && (
                    <div className="absolute left-16 bg-slate-900 text-white text-[11px] px-2.5 py-1.5 rounded-md opacity-0 group-hover/item:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
                      {label}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Profile Section */}
        <div className="p-4 bg-slate-50/50 border-t border-slate-100">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center flex-shrink-0 text-[11px] font-bold text-blue-700">
              AD
            </div>
            {!isCollapsed && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="flex-1 min-w-0"
              >
                <p className="text-xs font-bold text-slate-700 truncate">Admin User</p>
                <p className="text-[10px] text-slate-400 font-medium truncate">admin@school.edu</p>
              </motion.div>
            )}
            <button className="p-2 text-slate-400 hover:text-red-500 transition-colors">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Main Viewport */}
      <main className="flex-1 overflow-auto">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-10 px-8 flex items-center justify-between">
           <div className="flex items-center gap-2 text-slate-400 text-[10px] uppercase tracking-widest font-bold">
              <span>Admin</span>
              <ChevronRight size={12} />
              <span className="text-slate-900">{router.pathname.replace('/', '') || 'Dashboard'}</span>
           </div>
           
           <div className="flex items-center gap-4">
              <div className="hidden md:flex flex-col items-end">
                 <span className="text-[10px] font-bold text-slate-400 uppercase">System Status</span>
                 <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-600 font-bold text-emerald-600">Active</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                 </div>
              </div>
              <button className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-blue-600 transition-all">
                <Settings size={18} />
              </button>
           </div>
        </header>

        <div className="max-w-6xl mx-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}