
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth.middleware");
const {
    addHarvest,
    getMyHarvests,
    getHarvestSummary,
    updateHarvest
} = require("../controllers/harvest.controller");

router.put("/:harvestId", authenticateToken, updateHarvest);

// Get harvest summary
router.get("/summary", authenticateToken, getHarvestSummary);

// Get harvest records
router.get("/", authenticateToken, getMyHarvests);

// Add a new harvest batch
router.post("/", authenticateToken, addHarvest);

module.exports = router;
