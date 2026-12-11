/**
 * backend/routes/predict.js
 * Bridge between frontend upload and Python ML service.
 * Accepts an image, forwards to FastAPI, saves attendance record to MongoDB.
 */

const router = require("express").Router();
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

// Store upload in memory (not disk) for forwarding to ML service
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB max
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are accepted"));
    }
    cb(null, true);
  },
});

/**
 * POST /api/predict
 * Accepts: multipart/form-data with field "image" + optional "subject"
 * Returns: ML detections + saved attendance record ID
 */
router.post("/", upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image provided" });
    }

    const subject = req.body.subject || "General";

    // ── Forward image to Python ML service ───────────────────────────────────
    const form = new FormData();
    form.append("file", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const mlResponse = await axios.post(`${ML_SERVICE_URL}/predict`, form, {
      headers: form.getHeaders(),
      timeout: 30000,
    });

    const { detections, total_faces, identified, unknown } = mlResponse.data;

    // ── Enrich detections with roll numbers (from DB) ─────────────────────────
    const enrichedDetections = await Promise.all(
      detections.map(async (d) => {
        if (d.name === "Unknown") {
          return { ...d, rollNumber: null, status: "unknown" };
        }
        // Try to find matching student by name
        const student = await Student.findOne({
          name: { $regex: new RegExp(`^${d.name}$`, "i") },
          isActive: true,
        });
        return {
          studentName: d.name,
          rollNumber: student?.rollNumber || null,
          confidence: d.confidence,
          bbox: d.bbox,
          status: "present",
        };
      })
    );

    // ── Save attendance record to MongoDB ─────────────────────────────────────
    const record = await Attendance.create({
      date: new Date(),
      subject,
      detections: enrichedDetections,
    });

    res.json({
      attendanceId: record._id,
      detections: enrichedDetections,
      total_faces,
      identified,
      unknown,
    });
  } catch (err) {
    if (err.code === "ECONNREFUSED") {
      return res.status(503).json({
        error: "ML service is not running. Start the Python FastAPI server first.",
      });
    }
    next(err);
  }
});

/**
 * GET /api/predict/model-status
 * Check if ML service is up and model is loaded.
 */
router.get("/model-status", async (req, res) => {
  try {
    const { data } = await axios.get(`${ML_SERVICE_URL}/health`, { timeout: 5000 });
    res.json(data);
  } catch {
    res.status(503).json({ status: "ml_service_offline", model_loaded: false });
  }
});

/**
 * POST /api/predict/train
 * Trigger ML model training via the Python service.
 */
router.post("/train", async (req, res, next) => {
  try {
    const { data } = await axios.post(
      `${ML_SERVICE_URL}/train`,
      req.body,
      { timeout: 300000 } // 5 min timeout for training
    );
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/predict/metrics
 * Retrieve training evaluation metrics.
 */
router.get("/metrics", async (req, res, next) => {
  try {
    const { data } = await axios.get(`${ML_SERVICE_URL}/metrics`, { timeout: 5000 });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
