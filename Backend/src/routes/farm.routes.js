const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth.middleware");

const {
    createFarm,
    getMyFarms,
    updateFarm,
    createPlot,
    getFarmPlots,
    updatePlot,
    archivePlot,
    restorePlot
} = require("../controllers/farm.controller");

// Restore an archived plot
router.patch(
    "/:farmId/plots/:plotId/restore",
    authenticateToken,
    restorePlot
);

// Archive a plot
router.patch(
    "/:farmId/plots/:plotId/archive",
    authenticateToken,
    archivePlot
);

// Update a plot
router.put("/:farmId/plots/:plotId", authenticateToken, updatePlot);

// Get all plots inside a farm
router.get("/:farmId/plots", authenticateToken, getFarmPlots);
// Create plot inside a farm
router.post("/:farmId/plots", authenticateToken, createPlot);

// Create farm
router.post("/", authenticateToken, createFarm);

// Get all farms
router.get("/", authenticateToken, getMyFarms);

// Update farm
router.put("/:farmId", authenticateToken, updateFarm);

module.exports = router;