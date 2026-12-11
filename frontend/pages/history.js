/**
 * frontend/pages/history.js
 * View all past attendance sessions with drill-down.
 */

import { useState, useEffect } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import AttendanceTable from "../components/AttendanceTable";
import { format } from "date-fns";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function HistoryPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    axios.get(`${API}/attendance`)
      .then(({ data }) => setRecords(data.records))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm("Delete this attendance record?")) return;
    await axios.delete(`${API}/attendance/${id}`);
    setRecords(records.filter((r) => r._id !== id));
    if (selected?._id === id) setSelected(null);
  };

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Attendance History</h1>
        <p className="text-gray-500 mt-1">All recorded sessions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sessions List */}
        <div>
          {loading ? (
            <p className="text-gray-400 text-sm py-8 text-center">Loading...</p>
          ) : records.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No records yet.</p>
          ) : (
            <div className="space-y-3">
              {records.map((r) => (
                <div
                  key={r._id}
                  onClick={() => setSelected(r)}
                  className={`cursor-pointer bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition-all ${
                    selected?._id === r._id ? "border-indigo-400 ring-1 ring-indigo-300" : "border-gray-100"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{r.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {format(new Date(r.date), "PPpp")}
                      </p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-1 rounded-full">
                        {r.presentCount} present
                      </span>
                      {r.unknownCount > 0 && (
                        <span className="bg-red-100 text-red-600 text-xs font-medium px-2 py-1 rounded-full">
                          {r.unknownCount} unknown
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex justify-between items-center">
                    <p className="text-xs text-gray-400">
                      Total faces: {r.totalFaces}
                      {r.manuallyVerified && " · ✓ Verified"}
                    </p>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(r._id); }}
                      className="text-xs text-red-400 hover:text-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div>
          {selected ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-1">{selected.subject}</h2>
              <p className="text-sm text-gray-400 mb-4">
                {format(new Date(selected.date), "PPpp")}
              </p>
              <AttendanceTable detections={selected.detections} />
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-400 text-sm">
              Select a session to view details
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
