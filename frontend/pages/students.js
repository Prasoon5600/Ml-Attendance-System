import { useState, useEffect } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiPlus,
  FiTrash2,
  FiMail,
  FiUser,
  FiHash,
  FiX,
  FiSearch,
  FiUsers,
} from "react-icons/fi";
import Layout from "../components/Layout";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", rollNumber: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  const fetchStudents = async () => {
    try {
      const { data } = await axios.get(`${API}/students`);
      setStudents(data.students || []);
    } catch {
      setError("Failed to load database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/students`, form);
      setForm({ name: "", rollNumber: "", email: "" });
      setShowForm(false);
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.error || "Error saving.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Archive student ${name}?`)) return;
    try {
      await axios.delete(`${API}/students/${id}`);
      fetchStudents();
    } catch {
      alert("Action failed.");
    }
  };

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-blue-600 font-medium text-sm mb-1">
            <FiUsers />
            <span>Administration</span>
          </div>
          <h1 className="text-4xl font-semibold text-[#1F1F1F] tracking-tight">
            Student Directory
          </h1>
          <p className="text-[#444746] text-sm">
            Manage and track <span className="font-semibold text-black">{students.length}</span> enrolled students
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Bar */}
          <div className="relative group">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="text"
              placeholder="Search by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl w-64 focus:w-80 transition-all outline-none focus:ring-4 focus:ring-blue-50"
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-[#001D35] hover:bg-black text-white px-6 py-3 rounded-2xl font-medium transition-all shadow-md"
          >
            <FiPlus />
            <span>Add Student</span>
          </motion.button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-[32px] border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFD]/50">
              <th className="px-8 py-5 text-[11px] font-bold text-[#444746] uppercase tracking-[0.1em]">Student</th>
              <th className="px-8 py-5 text-[11px] font-bold text-[#444746] uppercase tracking-[0.1em]">Roll Number</th>
              <th className="px-8 py-5 text-[11px] font-bold text-[#444746] uppercase tracking-[0.1em]">Contact</th>
              <th className="px-8 py-5 text-[11px] font-bold text-[#444746] uppercase tracking-[0.1em] text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan="4" className="px-8 py-6"><div className="h-10 bg-gray-100 rounded-xl w-full"></div></td>
                </tr>
              ))
            ) : filtered.length > 0 ? (
              filtered.map((s) => (
                <tr key={s._id} className="group hover:bg-[#F8FAFD] transition-colors">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shadow-sm border border-blue-200/50">
                        {s.name[0]}
                      </div>
                      <div>
                        <p className="text-[15px] font-semibold text-gray-900 leading-none mb-1">{s.name}</p>
                        <span className="px-2 py-0.5 rounded-md bg-green-50 text-green-600 text-[10px] font-bold uppercase tracking-wider">Active</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-sm text-gray-600 font-mono font-medium">
                    {s.rollNumber}
                  </td>
                  <td className="px-8 py-5 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <FiMail className="text-gray-300" />
                      {s.email || <span className="italic text-gray-300 text-xs">No email added</span>}
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button
                      onClick={() => handleDelete(s._id, s.name)}
                      className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                    >
                      <FiTrash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="px-8 py-24 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-4 bg-gray-50 rounded-full text-gray-300">
                      <FiSearch size={32} />
                    </div>
                    <p className="text-gray-500 font-medium">No students found matching "{search}"</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Slide-over Side Panel */}
      <AnimatePresence>
        {showForm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowForm(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-[-20px_0_60px_-15px_rgba(0,0,0,0.1)] p-10 flex flex-col"
            >
              <div className="flex items-center justify-between mb-10">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Add Student</h2>
                  <p className="text-gray-500 text-sm mt-1">Fill in the profile details below.</p>
                </div>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <FiX size={28} />
                </button>
              </div>

              <form onSubmit={handleAdd} className="space-y-8 flex-1">
                <div className="space-y-6">
                   <div className="group space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Full Name</label>
                    <div className="relative">
                      <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                      <input
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 pl-12 pr-4 focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>

                  <div className="group space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Roll Number</label>
                    <div className="relative">
                      <FiHash className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                      <input
                        required
                        value={form.rollNumber}
                        onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 pl-12 pr-4 focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all"
                        placeholder="S10293"
                      />
                    </div>
                  </div>

                  <div className="group space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase ml-1">Email Address</label>
                    <div className="relative">
                      <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 pl-12 pr-4 focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all"
                        placeholder="john@university.edu"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100 mt-auto">
                   <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-blue-200 hover:bg-blue-700 disabled:bg-gray-300 active:scale-[0.98] transition-all"
                  >
                    {submitting ? "Saving to Database..." : "Create Student Profile"}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Layout>
  );
}