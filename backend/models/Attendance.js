/**
 * backend/models/Attendance.js
 * Mongoose schema for a single attendance session.
 */

const mongoose = require("mongoose");

const DetectionSchema = new mongoose.Schema(
  {
    studentName: String,
    rollNumber: String,
    confidence: Number,
    bbox: [Number], // [x1, y1, x2, y2]
    status: {
      type: String,
      enum: ["present", "unknown"],
      default: "present",
    },
  },
  { _id: false }
);

const AttendanceSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      default: Date.now,
    },
    subject: {
      type: String,
      trim: true,
      default: "General",
    },
    imagePath: String, // Path to original uploaded photo
    detections: [DetectionSchema],
    presentCount: { type: Number, default: 0 },
    unknownCount: { type: Number, default: 0 },
    totalFaces: { type: Number, default: 0 },
    // Manual override support
    manuallyVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Pre-save hook to compute counts
AttendanceSchema.pre("save", function (next) {
  this.presentCount = this.detections.filter((d) => d.status === "present").length;
  this.unknownCount = this.detections.filter((d) => d.status === "unknown").length;
  this.totalFaces = this.detections.length;
  next();
});

module.exports = mongoose.model("Attendance", AttendanceSchema);
