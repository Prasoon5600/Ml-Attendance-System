import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion"; // For that smooth Google-like feel
import Layout from "../components/Layout";
import FaceBox from "../components/FaceBox";
import AttendanceTable from "../components/AttendanceTable";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function UploadPage() {
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const onDrop = useCallback((accepted) => {
    if (!accepted.length) return;
    const file = accepted[0];
    setImageFile(file);
    setImageUrl(URL.createObjectURL(file));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png"] },
    maxFiles: 1,
  });

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("subject", subject || "General");
      const { data } = await axios.post(`${API}/predict`, formData);
      setResult(data);
    } catch (err) {
      setError("Model service is unavailable. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <main className="min-h-[80vh] flex flex-col items-center justify-center p-4">
        
        {/* Step 1: Branding / Title (Hides when result is shown) */}
        {!result && (
          <div className="text-center mb-10 transition-all">
            <h1 className="text-5xl font-medium text-gray-900 tracking-tight mb-4">
              Attendance <span className="text-blue-600">AI</span>
            </h1>
            <p className="text-gray-500 text-lg">Upload your classroom photo to sync records instantly.</p>
          </div>
        )}

        {/* The Main Interaction Canvas */}
        <div className={`w-full transition-all duration-700 ease-in-out ${result ? 'max-w-6xl' : 'max-w-2xl'}`}>
          
          <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
            
            {!result ? (
              /* UPLOAD STATE */
              <div className="p-8">
                <div className="flex gap-4 mb-6">
                   <div className="flex-1 relative">
                      <input 
                        type="text" 
                        placeholder="Subject Name (e.g. History 101)" 
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full bg-gray-50 border-none rounded-2xl px-6 py-4 text-gray-700 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                      />
                   </div>
                </div>

                <div 
                  {...getRootProps()} 
                  className={`relative group cursor-pointer border-2 border-dashed rounded-[24px] transition-all py-16 flex flex-col items-center justify-center
                    ${isDragActive ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 hover:bg-gray-50'}`}
                >
                  <input {...getInputProps()} />
                  
                  {imageUrl ? (
                    <div className="text-center">
                      <img src={imageUrl} className="h-48 rounded-xl mb-4 shadow-md object-cover" />
                      <p className="text-blue-600 font-medium">Image Selected! Tap to change</p>
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
                      </div>
                      <p className="text-gray-600 text-lg font-medium">Drop class photo here</p>
                      <p className="text-gray-400">High resolution JPG or PNG recommended</p>
                    </>
                  )}
                </div>

                <div className="mt-8 flex justify-center">
                  <button
                    onClick={handleSubmit}
                    disabled={!imageFile || loading}
                    className="px-10 py-4 bg-gray-900 text-white rounded-full font-medium hover:bg-black disabled:bg-gray-200 disabled:text-gray-400 transition-all shadow-xl hover:shadow-2xl flex items-center gap-3"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Analyzing Faces...
                      </span>
                    ) : "Start Detection"}
                  </button>
                </div>
              </div>
            ) : (
              /* RESULT STATE - Split View */
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col md:flex-row divide-x divide-gray-100 min-h-[600px]"
              >
                {/* Left Side: Visuals */}
                <div className="md:w-1/2 p-6 bg-gray-50/50">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Processed Image</span>
                    <button onClick={() => setResult(null)} className="text-sm text-blue-600 hover:underline">New Upload</button>
                  </div>
                  <FaceBox imageUrl={imageUrl} detections={result.detections} />
                </div>

                {/* Right Side: Data */}
                <div className="md:w-1/2 p-8 flex flex-col">
                  <div className="flex gap-4 mb-8">
                    <div className="flex-1 bg-blue-50/50 p-4 rounded-2xl">
                      <p className="text-blue-600 text-xs font-bold uppercase">Detected</p>
                      <p className="text-3xl font-light text-blue-900">{result.total_faces}</p>
                    </div>
                    <div className="flex-1 bg-green-50/50 p-4 rounded-2xl">
                      <p className="text-green-600 text-xs font-bold uppercase">Identified</p>
                      <p className="text-3xl font-light text-green-900">{result.identified}</p>
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto max-h-[400px]">
                    <AttendanceTable detections={result.detections} />
                  </div>
                  
                  <button className="mt-6 w-full py-4 bg-blue-600 text-white rounded-2xl font-medium shadow-lg hover:shadow-blue-200 transition-all">
                    Export to Google Sheets
                  </button>
                </div>
              </motion.div>
            )}
          </div>
          
          {error && (
            <div className="mt-4 text-center text-red-500 text-sm bg-red-50 py-2 rounded-lg">
              {error}
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
}