const express = require("express");
const router = express.Router();

const db = require("../config/db");
const authenticateToken = require("../middleware/auth.middleware");

// Get all active crops
router.get("/", authenticateToken, async (req, res) => {
    try {
        const [crops] = await db.execute(
            `SELECT
                crop_id,
                crop_code,
                name_en,
                name_mr,
                name_hi,
                category,
                quantity_unit
             FROM crops
             WHERE is_active = 1
             ORDER BY name_en ASC`
        );

        return res.status(200).json({
            success: true,
            totalCrops: crops.length,
            crops
        });

    } catch (error) {
        console.error("Get crops error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch crops."
        });
    }
});

module.exports = router;