const salesRoutes = require("./routes/sales.routes");
const harvestRoutes = require("./routes/harvest.routes");
const expenseRoutes = require("./routes/expense.routes");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

const authRoutes = require("./routes/auth.routes");
const farmRoutes = require("./routes/farm.routes");
const cropRoutes = require("./routes/crop.routes");
const cycleRoutes = require("./routes/cycle.routes");

const authenticateToken = require("./middleware/auth.middleware");

const app = express();
const PORT = process.env.PORT || 5000;

// Global middleware - must run before API routes
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use("/api/expenses", expenseRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/harvest", harvestRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/farms", farmRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/cycles", cycleRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to KrishiLedger API!");
});

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "KrishiLedger Backend is running!",
        status: "Healthy"
    });
});

// Protected test route
app.get("/api/protected", authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentication successful!",
        user: req.user
    });
});

// Database health check
app.get("/api/db-health", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS databaseName"
        );

        res.status(200).json({
            success: true,
            message: "Database connected successfully!",
            database: rows[0].databaseName
        });

    } catch (error) {
        console.error("Database Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`KrishiLedger server running on port ${PORT}`);
});
