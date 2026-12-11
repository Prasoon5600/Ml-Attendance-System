/**
 * frontend/components/AttendanceTable.js
 * Displays a list of detections from a prediction result.
 */

export default function AttendanceTable({ detections = [] }) {
  if (!detections.length) {
    return (
      <p className="text-gray-400 text-sm text-center py-6">No detections to display.</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
          <tr>
            <th className="px-4 py-3 text-left">#</th>
            <th className="px-4 py-3 text-left">Name</th>
            <th className="px-4 py-3 text-left">Roll No.</th>
            <th className="px-4 py-3 text-left">Confidence</th>
            <th className="px-4 py-3 text-left">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {detections.map((det, idx) => {
            const isUnknown = det.status === "unknown" || det.studentName === "Unknown";
            const confidence = det.confidence ?? 0;
            const confPct = Math.round(confidence * 100);

            return (
              <tr key={idx} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-gray-400">{idx + 1}</td>
                <td className="px-4 py-3 font-medium text-gray-800">
                  {isUnknown ? (
                    <span className="text-red-500">Unknown Face</span>
                  ) : (
                    det.studentName || det.name
                  )}
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {det.rollNumber || "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          confPct >= 80
                            ? "bg-green-500"
                            : confPct >= 60
                            ? "bg-yellow-400"
                            : "bg-red-400"
                        }`}
                        style={{ width: `${confPct}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-600">{confPct}%</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      isUnknown
                        ? "bg-red-100 text-red-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {isUnknown ? "Unknown" : "Present"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
