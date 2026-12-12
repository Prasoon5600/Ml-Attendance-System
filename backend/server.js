
/**
 * backend/server.js
 * Express backend compatible with Docker and Vercel.
 */

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");

const studentRoutes = require("./routes/students");
const attendanceRoutes = require("./routes/attendance");
const predictRoutes = require("./routes/predict");

const app = express();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// ── Middleware ──────────────────────────────────────────────

app.use(cors({
    origin: [
         process.env.FRONTEND_URL || "http://localhost:3000"
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true
}));


app.use(morgan("dev"));

app.use(express.json({ limit: "20mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "20mb"
}));

// ── MongoDB Connection ───────────────────────────────────────

let dbConnectionPromise = null;

async function connectToDatabase() {

    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!MONGO_URI) {
        throw new Error("MONGO_URI is not configured");
    }

    if (!dbConnectionPromise) {

        const connectionPromise = mongoose.connect(MONGO_URI);

        dbConnectionPromise = connectionPromise;

        try {
            await connectionPromise;
        } catch (error) {
            dbConnectionPromise = null;
            throw error;
        } finally {
            if (dbConnectionPromise === connectionPromise) {
                dbConnectionPromise = null;
            }
        }

    } else {
        await dbConnectionPromise;
    }
}

// ── Health Check ────────────────────────────────────────────

app.get("/api/health", (req, res) => {

    res.status(200).json({
        status: "ok",
        message: "Backend is running",
        database:
            mongoose.connection.readyState === 1
                ? "connected"
                : "disconnected",
        timestamp: new Date()
    });

});

// ── Database Middleware ─────────────────────────────────────

app.use(async (req, res, next) => {

    try {
        await connectToDatabase();
        next();
    } catch (error) {
        console.error("[DB ERROR]", error.message);

        res.status(503).json({
            error: "Database connection failed",
            message: error.message
        });
    }

});

// ── API Routes ──────────────────────────────────────────────

app.use("/api/students", studentRoutes);

app.use("/api/attendance", attendanceRoutes);

app.use("/api/predict", predictRoutes);

// ── 404 Handler ─────────────────────────────────────────────

app.use((req, res) => {

    res.status(404).json({
        error: "Route not found",
        path: req.originalUrl
    });

});

// ── Global Error Handler ────────────────────────────────────

app.use((err, req, res, next) => {

    console.error("[ERROR]", err.message);

    res.status(err.status || 500).json({
        error: err.message || "Internal Server Error"
    });

});

// ── Vercel Export ───────────────────────────────────────────

module.exports = app;

// ── Docker / Local Development ───────────────────────────────

if (require.main === module) {

    connectToDatabase()
        .then(() => {

            console.log("[DB] Connected to MongoDB");

            app.listen(PORT, () => {
                console.log(
                    `[SERVER] Running on http://localhost:${PORT}`
                );
            });

        })
        .catch((error) => {

            console.error(
                "[DB] Connection failed:",
                error.message
            );

            process.exitCode = 1;

        });

}
