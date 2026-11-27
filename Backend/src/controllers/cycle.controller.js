const db = require("../config/db");

const {
    isAreaWithinLimit
} = require("../utils/area.utils");

// Create a cultivation cycle
async function createCycle(req, res) {
    const connection = await db.getConnection();

    try {
        const userId = req.user.userId;

        const {
            plotId,
            cropId,
            seasonName,
            seasonYear,
            areaUsed,
            areaUnit = "acre",
            sowingDate,
            expectedHarvestDate
        } = req.body;

        // Basic validation
        if (
            !plotId ||
            !cropId ||
            !seasonName ||
            !seasonYear ||
            areaUsed === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Plot, crop, season, year and area are required."
            });
        }

        if (
            !Number.isInteger(Number(plotId)) ||
            !Number.isInteger(Number(cropId)) ||
            !Number.isInteger(Number(seasonYear)) ||
            Number(seasonYear) < 2000 ||
            Number(seasonYear) > 2100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plot, crop or season year."
            });
        }

        if (
            typeof seasonName !== "string" ||
            seasonName.trim().length < 2 ||
            seasonName.trim().length > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Season name must contain 2 to 50 characters."
            });
        }

        const area = Number(areaUsed);

        if (
            !Number.isFinite(area) ||
            area <= 0 ||
            !/^\d+(\.\d{1,4})?$/.test(String(areaUsed))
        ) {
            return res.status(400).json({
                success: false,
                message: "Area must be positive with up to 4 decimal places."
            });
        }

        const allowedUnits = ["acre", "hectare", "guntha"];

        if (!allowedUnits.includes(areaUnit)) {
            return res.status(400).json({
                success: false,
                message: "Invalid area unit."
            });
        }

        // Validate dates
        function isValidDate(value) {
            if (!value) return true;

            if (
                typeof value !== "string" ||
                !/^\d{4}-\d{2}-\d{2}$/.test(value)
            ) {
                return false;
            }

            const date = new Date(`${value}T00:00:00Z`);

            return (
                !Number.isNaN(date.getTime()) &&
                date.toISOString().slice(0, 10) === value
            );
        }

        if (
            !isValidDate(sowingDate) ||
            !isValidDate(expectedHarvestDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Dates must be valid and use YYYY-MM-DD format."
            });
        }

        if (
            sowingDate &&
            expectedHarvestDate &&
            expectedHarvestDate < sowingDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Expected harvest date cannot be before sowing date."
            });
        }

        await connection.beginTransaction();

        // Check plot ownership and lock plot row
        const [plots] = await connection.execute(
            `SELECT
                p.plot_id,
                p.area,
                p.area_unit,
                p.is_active
             FROM farm_plots p
             INNER JOIN farms f ON p.farm_id = f.farm_id
             WHERE p.plot_id = ?
             AND f.user_id = ?
             FOR UPDATE`,
            [plotId, userId]
        );

        if (plots.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Plot not found or you do not own this plot."
            });
        }

        const plot = plots[0];

        if (!plot.is_active) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Cannot use an archived plot."
            });
        }

        // Check crop exists and is active
        const [crops] = await connection.execute(
            `SELECT crop_id
             FROM crops
             WHERE crop_id = ?
             AND is_active = 1`,
            [cropId]
        );

        if (crops.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Crop not found or inactive."
            });
        }

        // Check cultivated area against plot area
        const areaAllowed = isAreaWithinLimit(
            area,
            areaUnit,
            plot.area,
            plot.area_unit
        );

        if (!areaAllowed) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Cultivated area cannot exceed the plot area."
            });
        }

        // Insert cultivation cycle
        const [result] = await connection.execute(
            `INSERT INTO cultivation_cycles
            (
                plot_id,
                crop_id,
                season_name,
                season_year,
                area_used,
                area_unit,
                sowing_date,
                expected_harvest_date,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'planned')`,
            [
                plotId,
                cropId,
                seasonName.trim(),
                seasonYear,
                area,
                areaUnit,
                sowingDate || null,
                expectedHarvestDate || null
            ]
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Cultivation cycle created successfully.",
            cycleId: result.insertId
        });

    } catch (error) {
        await connection.rollback();

        console.error("Create cycle error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create cultivation cycle."
        });

    } finally {
        connection.release();
    }
}

// Get all cultivation cycles of logged-in farmer
async function getMyCycles(req, res) {
    try {
        const userId = req.user.userId;

        const [cycles] = await db.execute(
            `SELECT
                cc.cycle_id,
                cc.season_name,
                cc.season_year,
                cc.area_used,
                cc.area_unit,
                cc.sowing_date,
                cc.expected_harvest_date,
                cc.actual_harvest_date,
                cc.status,
                p.plot_id,
                p.plot_name,
                f.farm_id,
                f.farm_name,
                c.crop_id,
                c.crop_code,
                c.name_en,
                c.name_mr,
                c.name_hi,
                c.quantity_unit
             FROM cultivation_cycles cc
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             INNER JOIN crops c
                ON cc.crop_id = c.crop_id
             WHERE f.user_id = ?
             ORDER BY cc.created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            totalCycles: cycles.length,
            cycles
        });

    } catch (error) {
        console.error("Get cycles error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch cultivation cycles."
        });
    }
}

// Update cultivation cycle status
async function updateCycleStatus(req, res) {
    const connection = await db.getConnection();

    try {
        const userId = req.user.userId;
        const cycleId = req.params.cycleId;
        const { status } = req.body;

        const allowedStatuses = [
            "planned",
            "active",
            "harvested",
            "completed"
        ];

        if (!Number.isInteger(Number(cycleId)) || Number(cycleId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid cultivation cycle ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid cultivation cycle status."
            });
        }

        await connection.beginTransaction();

        const [cycles] = await connection.execute(
            `SELECT cc.cycle_id, cc.status
             FROM cultivation_cycles cc
             INNER JOIN farm_plots p ON cc.plot_id = p.plot_id
             INNER JOIN farms f ON p.farm_id = f.farm_id
             WHERE cc.cycle_id = ?
             AND f.user_id = ?
             FOR UPDATE`,
            [cycleId, userId]
        );

        if (cycles.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Cultivation cycle not found."
            });
        }

        const currentStatus = cycles[0].status;

        const allowedTransitions = {
            planned: ["active"],
            active: ["harvested"],
            harvested: ["completed"],
            completed: []
        };

        if (
            currentStatus !== status &&
            !allowedTransitions[currentStatus].includes(status)
        ) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: `Cannot change status from ${currentStatus} to ${status}.`
            });
        }

        await connection.execute(
            `UPDATE cultivation_cycles
             SET status = ?,
                 actual_harvest_date = CASE
                     WHEN ? = 'harvested'
                     THEN CURRENT_DATE
                     ELSE actual_harvest_date
                 END
             WHERE cycle_id = ?`,
            [status, status, cycleId]
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Cultivation cycle status updated successfully.",
            cycleId: Number(cycleId),
            previousStatus: currentStatus,
            currentStatus: status
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update cycle status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update cultivation cycle status."
        });

    } finally {
        connection.release();
    }
}

module.exports = {
    createCycle,
    getMyCycles,
    updateCycleStatus
};