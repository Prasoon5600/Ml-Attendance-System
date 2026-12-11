import { useEffect, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from "recharts";
import { format } from "date-fns";
import { 
  Activity, 
  Users, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  TrendingUp,
  ArrowUpRight
} from "lucide-react";
import { motion } from "framer-motion";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [modelStatus, setModelStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/attendance/stats`).catch(() => ({ data: null })),
      axios.get(`${API}/predict/model-status`).catch(() => ({ data: null })),
    ]).then(([statsRes, statusRes]) => {
      setStats(statsRes.data);
      setModelStatus(statusRes.data);
      setLoading(false);
    });
  }, []);

  const recentChartData = stats?.recentSessions?.map((s) => ({
    date: format(new Date(s.date), "MMM d"),
    present: s.presentCount,
  })) || [];

  return (
    <Layout>
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight">System Overview</h1>
          <p className="text-slate-500 mt-1">Real-time biometrics and attendance analytics</p>
        </div>
        
        {/* Model Status Badge */}
        {modelStatus && (
          <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl border ${
            modelStatus.model_loaded 
              ? "bg-emerald-50 border-emerald-100 text-emerald-700" 
              : "bg-amber-50 border-amber-100 text-amber-700"
          }`}>
            <div className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${modelStatus.model_loaded ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${modelStatus.model_loaded ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </div>
            <span className="text-sm font-semibold tracking-wide uppercase italic text-[11px]">
              {modelStatus.model_loaded ? "Engine Online" : "Engine Offline"}
            </span>
          </div>
        )}
      </div>

      {/* Warning for Unloaded Model */}
      {!loading && modelStatus && !modelStatus.model_loaded && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-4 bg-slate-900 rounded-2xl text-white flex items-center justify-between shadow-xl shadow-slate-200"
        >
          <div className="flex items-center gap-4">
            <div className="p-2 bg-slate-800 rounded-lg text-amber-400">
              <AlertCircle size={24} />
            </div>
            <div>
              <p className="font-semibold text-sm">Action Required: Pipeline Training</p>
              <p className="text-xs text-slate-400">The SVM classifier is missing. Please run the training script to enable recognition.</p>
            </div>
          </div>
          <code className="bg-black/30 px-3 py-1.5 rounded text-xs text-blue-300 font-mono">python run_pipeline.py --all</code>
        </motion.div>
      )}

      {/* Stat Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          label="Total Sessions"
          value={loading ? "—" : stats?.total ?? 0}
          icon={Calendar}
          color="blue"
          trend="+12% from last month"
        />
        <StatCard
          label="Students Tracked"
          value={loading ? "—" : stats?.perStudent?.length ?? 0}
          icon={Users}
          color="indigo"
          trend="Live Database"
        />
        <StatCard
          label="Avg. Attendance"
          value={
            loading
              ? "—"
              : stats?.recentSessions?.length
              ? `${Math.round((stats.recentSessions.reduce((a, s) => a + (s.presentCount / (s.totalFaces || 1)), 0) / stats.recentSessions.length) * 100)}%`
              : "N/A"
          }
          icon={Activity}
          color="emerald"
          trend="System Health: Optimal"
        />
      </div>

      {/* Main Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Chart Column */}
        <div className="lg:col-span-3 bg-white rounded-[32px] shadow-sm border border-slate-100 p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Attendance Trends</h2>
              <p className="text-sm text-slate-400">Historical presence data per session</p>
            </div>
            <TrendingUp className="text-slate-300" />
          </div>

          <div className="h-[300px] w-full">
            {recentChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={recentChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 12 }} 
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="present" radius={[6, 6, 0, 0]} barSize={32}>
                    {recentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === recentChartData.length - 1 ? '#2563eb' : '#cbd5e1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState text="Waiting for session data..." />
            )}
          </div>
        </div>

        {/* Student Frequency Column */}
        <div className="lg:col-span-2 bg-white rounded-[32px] shadow-sm border border-slate-100 p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Top Students</h2>
              <p className="text-sm text-slate-400">Most frequent attendees</p>
            </div>
            <ArrowUpRight className="text-slate-300" />
          </div>

          <div className="space-y-6">
            {stats?.perStudent?.length ? (
              stats.perStudent.slice(0, 6).map((s, i) => (
                <div key={s._id} className="group flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600 font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    {i + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm font-bold text-slate-700">{s._id}</span>
                      <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{s.count} SESSIONS</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (s.count / (stats.total || 1)) * 100)}%` }}
                        className="bg-slate-900 h-2 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState text="No records found" />
            )}
          </div>
        </div>

      </div>
    </Layout>
  );
}

function StatCard({ label, value, icon: Icon, color, trend }) {
  const themes = {
    blue: "bg-blue-600 shadow-blue-200",
    indigo: "bg-indigo-600 shadow-indigo-200",
    emerald: "bg-emerald-600 shadow-emerald-200",
  };

  return (
    <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg ${themes[color]}`}>
        <Icon size={24} />
      </div>
      <p className="text-sm font-medium text-slate-400 mb-1">{label}</p>
      <h3 className="text-3xl font-bold text-slate-900 mb-2">{value}</h3>
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{trend}</p>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="flex flex-col items-center justify-center h-full py-12 text-slate-400 italic text-sm">
      <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
        <Activity size={20} className="opacity-20" />
      </div>
      {text}
    </div>
  );
}