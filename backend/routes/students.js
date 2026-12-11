/**
 * backend/routes/students.js
 * CRUD routes for student management.
 */

const router = require("express").Router();
const Student = require("../models/Student");

// GET /api/students — list all active students
router.get("/", async (req, res, next) => {
  try {
    const students = await Student.find({ isActive: true }).sort({ name: 1 });
    res.json({ students, count: students.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/students/:id
router.get("/:id", async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json(student);
  } catch (err) {
    next(err);
  }
});

// POST /api/students — register a new student
router.post("/", async (req, res, next) => {
  try {
    const { name, rollNumber, email } = req.body;
    if (!name || !rollNumber) {
      return res.status(400).json({ error: "name and rollNumber are required" });
    }
    const existing = await Student.findOne({ rollNumber });
    if (existing) {
      return res.status(409).json({ error: "Roll number already registered" });
    }
    const student = await Student.create({ name, rollNumber, email });
    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
});

// PUT /api/students/:id — update student info
router.put("/:id", async (req, res, next) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json(student);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/students/:id — soft delete
router.delete("/:id", async (req, res, next) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json({ message: "Student removed", student });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
