/**
 * backend/routes/attendance.js
 * Routes for creating and querying attendance records.
 */

const router = require("express").Router();
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");

// GET /api/attendance — list all sessions (with optional date filter)
router.get("/", async (req, res, next) => {
  try {
    const { from, to, subject } = req.query;
    const filter = {};
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }
    if (subject) filter.subject = subject;

    const records = await Attendance.find(filter).sort({ date: -1 }).limit(100);
    res.json({ records, count: records.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/attendance/stats — dashboard summary
router.get("/stats", async (req, res, next) => {
  try {
    const total = await Attendance.countDocuments();
    const recentSessions = await Attendance.find()
      .sort({ date: -1 })
      .limit(7)
      .select("date presentCount totalFaces subject");

    // Per-student attendance frequency
    const pipeline = [
      { $unwind: "$detections" },
      { $match: { "detections.status": "present" } },
      {
        $group: {
          _id: "$detections.studentName",
          count: { $sum: 1 },
          avgConfidence: { $avg: "$detections.confidence" },
        },
      },
      { $sort: { count: -1 } },
    ];
    const perStudent = await Attendance.aggregate(pipeline);

    res.json({ total, recentSessions, perStudent });
  } catch (err) {
    next(err);
  }
});

// GET /api/attendance/:id — single session detail
router.get("/:id", async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ error: "Record not found" });
    res.json(record);
  } catch (err) {
    next(err);
  }
});

// POST /api/attendance — create a new attendance record manually
router.post("/", async (req, res, next) => {
  try {
    const record = await Attendance.create(req.body);
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/attendance/:id/verify — manually verify/correct detections
router.patch("/:id/verify", async (req, res, next) => {
  try {
    const { detections } = req.body; // corrected detections array
    const record = await Attendance.findByIdAndUpdate(
      req.params.id,
      { detections, manuallyVerified: true },
      { new: true }
    );
    if (!record) return res.status(404).json({ error: "Record not found" });
    res.json(record);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/attendance/:id
router.delete("/:id", async (req, res, next) => {
  try {
    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ message: "Attendance record deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
