
const db = require("../config/db");

// Create a new farm
async function createFarm(req, res) {
    try {
        const {
            farmName,
            village,
            taluka,
            district,
            state = "Maharashtra",
            pincode
        } = req.body;

        // Validate farm name
        if (
            typeof farmName !== "string" ||
            farmName.trim().length < 2 ||
            farmName.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Farm name must contain 2 to 100 characters."
            });
        }

        // Validate optional text fields
        const optionalFields = {
            village,
            taluka,
            district,
            state
        };

        for (const [field, value] of Object.entries(optionalFields)) {
            if (
                value !== undefined &&
                value !== null &&
                (typeof value !== "string" || value.trim().length > 100)
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field}.`
                });
            }
        }

        // Validate optional pincode
        if (
            pincode !== undefined &&
            pincode !== null &&
            (typeof pincode !== "string" ||
             !/^\d{6}$/.test(pincode))
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 6-digit pincode."
            });
        }

        // Get farmer ID from verified JWT
        const userId = req.user.userId;

        const [result] = await db.execute(
            `INSERT INTO farms
            (user_id, farm_name, village, taluka, district, state, pincode)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                farmName.trim(),
                village?.trim() || null,
                taluka?.trim() || null,
                district?.trim() || null,
                state.trim(),
                pincode || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Farm created successfully.",
            farm: {
                farmId: result.insertId,
                userId,
                farmName: farmName.trim(),
                village: village?.trim() || null,
                taluka: taluka?.trim() || null,
                district: district?.trim() || null,
                state: state.trim(),
                pincode: pincode || null
            }
        });

    } catch (error) {
        console.error("Create farm error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to create farm."
        });
    }
}


// Get all farms belonging to logged-in farmer
async function getMyFarms(req, res) {
    try {
        const userId = req.user.userId;

        const [farms] = await db.execute(
            `SELECT
                farm_id,
                farm_name,
                village,
                taluka,
                district,
                state,
                pincode,
                latitude,
                longitude,
                created_at
             FROM farms
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            totalFarms: farms.length,
            farms
        });

    } catch (error) {
        console.error("Get farms error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve farms."
        });
    }
}


async function updateFarm(req, res) {
    try {
        const userId = req.user.userId;
        const farmId = req.params.farmId;

        if (!/^[1-9]\d*$/.test(farmId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm ID."
            });
        }

        const {
            farmName,
            village,
            taluka,
            district,
            state,
            pincode
        } = req.body;

        // Validate farm name
        if (
            farmName !== undefined &&
            (typeof farmName !== "string" ||
             farmName.trim().length < 2 ||
             farmName.trim().length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm name."
            });
        }

        const optionalFields = {
            village,
            taluka,
            district,
            state
        };

        for (const [field, value] of Object.entries(optionalFields)) {
            if (
                value !== undefined &&
                value !== null &&
                (typeof value !== "string" || value.trim().length > 100)
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field}.`
                });
            }
        }

        if (
            pincode !== undefined &&
            pincode !== null &&
            (typeof pincode !== "string" ||
             !/^\d{6}$/.test(pincode))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pincode."
            });
        }

        const [result] = await db.execute(
            `UPDATE farms
             SET
                farm_name = COALESCE(?, farm_name),
                village = COALESCE(?, village),
                taluka = COALESCE(?, taluka),
                district = COALESCE(?, district),
                state = COALESCE(?, state),
                pincode = COALESCE(?, pincode)
             WHERE farm_id = ?
             AND user_id = ?`,
            [
                farmName === undefined ? null : farmName.trim(),
                village === undefined ? null : village?.trim() || null,
                taluka === undefined ? null : taluka?.trim() || null,
                district === undefined ? null : district?.trim() || null,
                state === undefined ? null : state?.trim() || null,
                pincode === undefined ? null : pincode,
                farmId,
                userId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Farm not found or no changes made."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Farm updated successfully."
        });

    } catch (error) {
        console.error("Update farm error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update farm."
        });
    }
}


// Create a plot inside a farmer's farm
async function createPlot(req, res) {
    try {
        const userId = req.user.userId;
        const farmId = req.params.farmId;

        const {
            plotName,
            area,
            areaUnit = "acre",
            soilType
        } = req.body;

        // Validate farm ID
        if (!/^[1-9]\d*$/.test(farmId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm ID."
            });
        }

        // Validate plot name
        if (
            typeof plotName !== "string" ||
            plotName.trim().length < 2 ||
            plotName.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid plot name."
            });
        }

        // Validate area
        if (
            typeof area !== "number" ||
            !Number.isFinite(area) ||
            area <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Area must be a positive number."
            });
        }

        // Validate area unit
        const allowedUnits = [
            "acre",
            "hectare",
            "guntha",
            "sqft"
        ];

        if (!allowedUnits.includes(areaUnit)) {
            return res.status(400).json({
                success: false,
                message: "Invalid area unit."
            });
        }

        // Validate soil type
        if (
            soilType !== undefined &&
            soilType !== null &&
            (typeof soilType !== "string" ||
             soilType.trim().length > 50)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid soil type."
            });
        }

        // Check whether this farm belongs to the logged-in farmer
        const [farms] = await db.execute(
            `SELECT farm_id
             FROM farms
             WHERE farm_id = ?
             AND user_id = ?`,
            [farmId, userId]
        );

        if (farms.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Farm not found."
            });
        }

        // Insert plot
        const [result] = await db.execute(
            `INSERT INTO farm_plots
             (farm_id, plot_name, area, area_unit, soil_type)
             VALUES (?, ?, ?, ?, ?)`,
            [
                farmId,
                plotName.trim(),
                area,
                areaUnit,
                soilType?.trim() || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Plot created successfully.",
            plot: {
                plotId: result.insertId,
                farmId,
                plotName: plotName.trim(),
                area,
                areaUnit,
                soilType: soilType?.trim() || null
            }
        });

    } catch (error) {
        console.error("Create plot error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to create plot."
        });
    }
}

// Get all plots belonging to a farmer's farm
async function getFarmPlots(req, res) {
    try {
        const userId = req.user.userId;
        const farmId = req.params.farmId;

        // Validate farm ID
        if (!/^[1-9]\d*$/.test(farmId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm ID."
            });
        }

        // Verify farm ownership
        const [farms] = await db.execute(
            `SELECT farm_id, farm_name
             FROM farms
             WHERE farm_id = ?
             AND user_id = ?`,
            [farmId, userId]
        );

        if (farms.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Farm not found."
            });
        }

        // Get plots
        const [plots] = await db.execute(
            `SELECT
                plot_id,
                farm_id,
                plot_name,
                area,
                area_unit,
                soil_type,
                created_at
             FROM farm_plots
             WHERE farm_id = ?
             AND is_active = 1
             ORDER BY created_at DESC`,
            [farmId]
        );

        return res.status(200).json({
            success: true,
            farm: farms[0],
            totalPlots: plots.length,
            plots
        });

    } catch (error) {
        console.error("Get farm plots error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve plots."
        });
    }
}

// Update a plot belonging to a farmer's farm
// Update a plot belonging to a farmer's farm
async function updatePlot(req, res) {
    try {
        const userId = req.user.userId;
        const { farmId, plotId } = req.params;

        const {
            plotName,
            area,
            areaUnit,
            soilType
        } = req.body;

        // Validate IDs
        if (
            !/^[1-9]\d*$/.test(farmId) ||
            !/^[1-9]\d*$/.test(plotId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm or plot ID."
            });
        }

        // Check whether any field is provided
        if (
            plotName === undefined &&
            area === undefined &&
            areaUnit === undefined &&
            soilType === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update."
            });
        }

        // Validate plot name
        if (
            plotName !== undefined &&
            (typeof plotName !== "string" ||
             plotName.trim().length < 2 ||
             plotName.trim().length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plot name."
            });
        }

        // Validate area
        if (
            area !== undefined &&
            (typeof area !== "number" ||
             !Number.isFinite(area) ||
             area <= 0 ||
             !/^\d+(\.\d{1,4})?$/.test(String(area)))
        ) {
            return res.status(400).json({
                success: false,
                message: "Area must be positive with up to 4 decimal places."
            });
        }

        // Validate area unit
        const allowedUnits = [
            "acre",
            "hectare",
            "guntha",
            "sqft"
        ];

        if (
            areaUnit !== undefined &&
            !allowedUnits.includes(areaUnit)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid area unit."
            });
        }

        // Validate soil type
        if (
            soilType !== undefined &&
            soilType !== null &&
            (typeof soilType !== "string" ||
             soilType.trim().length > 50)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid soil type."
            });
        }

        // Verify farm and plot ownership
        const [plots] = await db.execute(
            `SELECT p.plot_id, p.plot_name, p.area,
                    p.area_unit, p.soil_type
             FROM farm_plots p
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE p.plot_id = ?
             AND p.farm_id = ?
             AND f.user_id = ?`,
            [plotId, farmId, userId]
        );

        if (plots.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plot not found."
            });
        }

        const existingPlot = plots[0];

        // Keep existing values when fields are not provided
        const updatedPlot = {
            plotName: plotName === undefined
                ? existingPlot.plot_name
                : plotName.trim(),

            area: area === undefined
                ? existingPlot.area
                : area,

            areaUnit: areaUnit === undefined
                ? existingPlot.area_unit
                : areaUnit,

            soilType: soilType === undefined
                ? existingPlot.soil_type
                : (soilType === null ? null : soilType.trim() || null)
        };

        // Update database
        await db.execute(
            `UPDATE farm_plots
             SET plot_name = ?,
                 area = ?,
                 area_unit = ?,
                 soil_type = ?
             WHERE plot_id = ?
             AND farm_id = ?`,
            [
                updatedPlot.plotName,
                updatedPlot.area,
                updatedPlot.areaUnit,
                updatedPlot.soilType,
                plotId,
                farmId
            ]
        );

        return res.status(200).json({
            success: true,
            message: "Plot updated successfully.",
            plot: {
                plotId,
                farmId,
                ...updatedPlot
            }
        });

    } catch (error) {
        console.error("Update plot error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update plot."
        });
    }
}
// Archive a plot without permanently deleting it
async function archivePlot(req, res) {
    try {
        const userId = req.user.userId;
        const { farmId, plotId } = req.params;

        // Validate IDs
        if (
            !/^[1-9]\d*$/.test(farmId) ||
            !/^[1-9]\d*$/.test(plotId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm or plot ID."
            });
        }

        // Verify farm and plot ownership
        const [plots] = await db.execute(
            `SELECT p.plot_id, p.is_active
             FROM farm_plots p
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE p.plot_id = ?
             AND p.farm_id = ?
             AND f.user_id = ?`,
            [plotId, farmId, userId]
        );

        if (plots.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plot not found."
            });
        }

        if (plots[0].is_active === 0) {
            return res.status(400).json({
                success: false,
                message: "Plot is already archived."
            });
        }

        // Archive plot
        await db.execute(
            `UPDATE farm_plots
             SET is_active = 0,
                 archived_at = CURRENT_TIMESTAMP
             WHERE plot_id = ?
             AND farm_id = ?`,
            [plotId, farmId]
        );

        return res.status(200).json({
            success: true,
            message: "Plot archived successfully."
        });

    } catch (error) {
        console.error("Archive plot error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to archive plot."
        });
    }
}
// Restore an archived plot
async function restorePlot(req, res) {
    try {
        const userId = req.user.userId;
        const { farmId, plotId } = req.params;

        // Validate IDs
        if (
            !/^[1-9]\d*$/.test(farmId) ||
            !/^[1-9]\d*$/.test(plotId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid farm or plot ID."
            });
        }

        // Verify farm and plot ownership
        const [plots] = await db.execute(
            `SELECT p.plot_id, p.is_active
             FROM farm_plots p
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE p.plot_id = ?
             AND p.farm_id = ?
             AND f.user_id = ?`,
            [plotId, farmId, userId]
        );

        if (plots.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Plot not found."
            });
        }

        if (plots[0].is_active === 1) {
            return res.status(400).json({
                success: false,
                message: "Plot is already active."
            });
        }

        // Restore plot
        await db.execute(
            `UPDATE farm_plots
             SET is_active = 1,
                 archived_at = NULL
             WHERE plot_id = ?
             AND farm_id = ?
             AND is_active = 0`,
            [plotId, farmId]
        );

        return res.status(200).json({
            success: true,
            message: "Plot restored successfully."
        });

    } catch (error) {
        console.error("Restore plot error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to restore plot."
        });
    }
}

module.exports = {
    createFarm,
    getMyFarms,
    updateFarm,
    createPlot,
    getFarmPlots,
    updatePlot,
    archivePlot,
    restorePlot
};