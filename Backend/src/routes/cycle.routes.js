const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth.middleware");

const {
    createCycle,
    getMyCycles,
    updateCycleStatus
} = require("../controllers/cycle.controller");

// Update cultivation cycle status
router.patch("/:cycleId/status", authenticateToken, updateCycleStatus);
// Get all cultivation cycles
router.get("/", authenticateToken, getMyCycles);

// Create cultivation cycle
router.post("/", authenticateToken, createCycle);

module.exports = router;