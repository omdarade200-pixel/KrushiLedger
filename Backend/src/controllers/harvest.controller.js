
const db = require("../config/db");

// Add a new harvest batch
async function addHarvest(req, res) {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const userId = req.user.userId;

        const {
            cycleId,
            harvestDate,
            quantity,
            quantityUnit = "kg",
            qualityGrade,
            damagedQuantity = 0,
            storageLocation
        } = req.body;

        // Validate required fields
        if (
            !cycleId ||
            !harvestDate ||
            quantity === undefined ||
            quantity === null
        ) {
            return res.status(400).json({
                success: false,
                message: "Cycle ID, harvest date and quantity are required."
            });
        }

        // Validate IDs and quantities
        if (!/^[1-9]\d*$/.test(String(cycleId))) {
            return res.status(400).json({
                success: false,
                message: "Invalid cycle ID."
            });
        }

        const decimalPattern = /^\d{1,11}(\.\d{1,3})?$/;

        if (
            !decimalPattern.test(String(quantity)) ||
            Number(quantity) <= 0 ||
            !Number.isFinite(Number(quantity))
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be greater than zero with up to 3 decimal places."
            });
        }

        if (
            !decimalPattern.test(String(damagedQuantity)) ||
            !Number.isFinite(Number(damagedQuantity)) ||
            Number(damagedQuantity) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid damaged quantity."
            });
        }

        if (Number(damagedQuantity) > Number(quantity)) {
            return res.status(400).json({
                success: false,
                message: "Damaged quantity cannot exceed harvested quantity."
            });
        }

        if (
            typeof quantityUnit !== "string" ||
            quantityUnit.trim().length === 0 ||
            quantityUnit.trim().length > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid quantity unit."
            });
        }

        if (
            qualityGrade !== undefined &&
            qualityGrade !== null &&
            (typeof qualityGrade !== "string" ||
                qualityGrade.trim().length > 30)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid quality grade."
            });
        }

        if (
            storageLocation !== undefined &&
            storageLocation !== null &&
            (typeof storageLocation !== "string" ||
                storageLocation.trim().length > 150)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid storage location."
            });
        }

        // Validate date format and actual calendar date
        if (!/^\d{4}-\d{2}-\d{2}$/.test(harvestDate)) {
            return res.status(400).json({
                success: false,
                message: "Harvest date must use YYYY-MM-DD format."
            });
        }

        const parsedDate = new Date(`${harvestDate}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== harvestDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid harvest date."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        // Verify cycle ownership and lock the cycle
        const [cycles] = await connection.execute(
            `SELECT
                cc.cycle_id,
                cc.status,
                DATE_FORMAT(cc.sowing_date, '%Y-%m-%d') AS sowing_date,
                cc.expected_harvest_date,
                c.quantity_unit
             FROM cultivation_cycles cc
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             JOIN crops c
                ON cc.crop_id = c.crop_id
             WHERE cc.cycle_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [cycleId, userId]
        );

        if (cycles.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Cultivation cycle not found."
            });
        }

        const cycle = cycles[0];

        if (cycle.status !== "active") {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Harvest can only be recorded for an active cultivation cycle."
            });
        }

        if (
            cycle.sowing_date &&
            harvestDate < String(cycle.sowing_date).slice(0, 10)
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Harvest date cannot be before sowing date."
            });
        }

        // Enforce the crop's configured quantity unit
        if (quantityUnit.trim() !== cycle.quantity_unit) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: `This crop requires quantity unit: ${cycle.quantity_unit}.`
            });
        }

        // Generate the next batch number safely
        const [batchRows] = await connection.execute(
            `SELECT COALESCE(MAX(batch_number), 0) + 1 AS nextBatchNumber
             FROM harvest_batches
             WHERE cycle_id = ?`,
            [cycleId]
        );

        const batchNumber = batchRows[0].nextBatchNumber;

        // Insert harvest batch
        const [result] = await connection.execute(
            `INSERT INTO harvest_batches (
                cycle_id,
                batch_number,
                harvest_date,
                quantity,
                quantity_unit,
                quality_grade,
                damaged_quantity,
                storage_location
             )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                cycleId,
                batchNumber,
                harvestDate,
                String(quantity),
                quantityUnit.trim(),
                qualityGrade ? qualityGrade.trim() : null,
                String(damagedQuantity),
                storageLocation ? storageLocation.trim() : null
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Harvest batch recorded successfully.",
            harvest: {
                harvestId: result.insertId,
                cycleId: Number(cycleId),
                batchNumber,
                harvestDate,
                harvestedQuantity: String(quantity),
                damagedQuantity: String(damagedQuantity),
                saleableQuantity: (
                    Number(quantity) - Number(damagedQuantity)
                ).toFixed(3),
                quantityUnit: quantityUnit.trim()
            }
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Add harvest error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "This harvest batch number already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to record harvest."
        });

    } finally {
        connection.release();
    }
}


// Get all harvest records of the logged-in farmer
async function getMyHarvests(req, res) {
    try {
        const userId = req.user.userId;
        const { cycleId } = req.query;

        if (
            cycleId !== undefined &&
            !/^[1-9]\d*$/.test(String(cycleId))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cycle ID."
            });
        }

        const [harvests] = await db.execute(
            `SELECT
                hb.harvest_id,
                hb.cycle_id,
                hb.batch_number,
                hb.harvest_date,
                hb.quantity AS harvested_quantity,
                hb.damaged_quantity,
                hb.quantity - hb.damaged_quantity AS saleable_quantity,
                hb.quantity_unit,
                hb.quality_grade,
                hb.storage_location,
                cc.season_name,
                cc.season_year,
                c.name_en AS crop_name,
                fp.plot_name,
                f.farm_name
             FROM harvest_batches hb
             JOIN cultivation_cycles cc
                ON hb.cycle_id = cc.cycle_id
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             JOIN crops c
                ON cc.crop_id = c.crop_id
             WHERE f.user_id = ?
               AND (? IS NULL OR hb.cycle_id = ?)
             ORDER BY
                hb.harvest_date DESC,
                hb.harvest_id DESC`,
            [userId, cycleId || null, cycleId || null]
        );

        return res.status(200).json({
            success: true,
            totalBatches: harvests.length,
            summary: {
                totalHarvested: harvests.reduce(
                    (sum, item) => sum + Number(item.harvested_quantity),
                    0
                ).toFixed(3),

                totalDamaged: harvests.reduce(
                    (sum, item) => sum + Number(item.damaged_quantity),
                    0
                ).toFixed(3),

                totalSaleable: harvests.reduce(
                    (sum, item) => sum + Number(item.saleable_quantity),
                    0
                ).toFixed(3)
            },
            harvests
        });

    } catch (error) {
        console.error("Get harvests error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch harvest records."
        });
    }
}

 // Get harvest summary for the logged-in farmer
async function getHarvestSummary(req, res) {
    try {
        const userId = req.user.userId;
        const { cycleId } = req.query;

        if (
            cycleId !== undefined &&
            !/^[1-9]\d*$/.test(String(cycleId))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cycle ID."
            });
        }

        // Overall harvest summary
        const [summaryRows] = await db.execute(
            `SELECT
                COUNT(*) AS totalBatches,
                COALESCE(SUM(hb.quantity), 0) AS totalHarvested,
                COALESCE(SUM(hb.damaged_quantity), 0) AS totalDamaged,
                COALESCE(
                    SUM(hb.quantity - hb.damaged_quantity), 0
                ) AS totalSaleable
             FROM harvest_batches hb
             JOIN cultivation_cycles cc
                ON hb.cycle_id = cc.cycle_id
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             WHERE f.user_id = ?
               AND (? IS NULL OR hb.cycle_id = ?)`,
            [userId, cycleId || null, cycleId || null]
        );

        // Crop-wise harvest summary
        const [cropSummary] = await db.execute(
            `SELECT
                c.crop_id,
                c.name_en AS crop_name,
                hb.quantity_unit,
                COUNT(hb.harvest_id) AS totalBatches,
                SUM(hb.quantity) AS totalHarvested,
                SUM(hb.damaged_quantity) AS totalDamaged,
                SUM(
                    hb.quantity - hb.damaged_quantity
                ) AS totalSaleable
             FROM harvest_batches hb
             JOIN cultivation_cycles cc
                ON hb.cycle_id = cc.cycle_id
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             JOIN crops c
                ON cc.crop_id = c.crop_id
             WHERE f.user_id = ?
               AND (? IS NULL OR hb.cycle_id = ?)
             GROUP BY c.crop_id, c.name_en, hb.quantity_unit
             ORDER BY c.name_en ASC`,
            [userId, cycleId || null, cycleId || null]
        );

        const summary = summaryRows[0];

        return res.status(200).json({
            success: true,
            summary: {
                totalBatches: Number(summary.totalBatches),
                totalHarvested: String(summary.totalHarvested),
                totalDamaged: String(summary.totalDamaged),
                totalSaleable: String(summary.totalSaleable)
            },
            cropSummary
        });

    } catch (error) {
        console.error("Harvest summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate harvest summary."
        });
    }
}

// Update an existing harvest batch
async function updateHarvest(req, res) {
    const connection = await db.getConnection();
    let transactionStarted = false;

    try {
        const userId = req.user.userId;
        const { harvestId } = req.params;

        const {
            harvestDate,
            quantity,
            quantityUnit,
            qualityGrade,
            damagedQuantity,
            storageLocation
        } = req.body;

        // Validate harvest ID
        if (!/^[1-9]\d*$/.test(String(harvestId))) {
            return res.status(400).json({
                success: false,
                message: "Invalid harvest ID."
            });
        }

        // Validate required fields
        if (
            harvestDate === undefined ||
            quantity === undefined ||
            damagedQuantity === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Harvest date, quantity and damaged quantity are required."
            });
        }

        const decimalPattern = /^\d{1,11}(\.\d{1,3})?$/;

        if (
            !decimalPattern.test(String(quantity)) ||
            Number(quantity) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid harvested quantity."
            });
        }

        if (
            !decimalPattern.test(String(damagedQuantity)) ||
            Number(damagedQuantity) < 0 ||
            Number(damagedQuantity) > Number(quantity)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid damaged quantity."
            });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(harvestDate)) {
            return res.status(400).json({
                success: false,
                message: "Harvest date must use YYYY-MM-DD format."
            });
        }

        const parsedDate = new Date(`${harvestDate}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== harvestDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid harvest date."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        // Get and lock the existing harvest record
        const [harvestRows] = await connection.execute(
            `SELECT
                hb.*,
                cc.status AS cycle_status,
                DATE_FORMAT(cc.sowing_date, '%Y-%m-%d') AS sowing_date,
                c.quantity_unit AS crop_quantity_unit
             FROM harvest_batches hb
             JOIN cultivation_cycles cc
                ON hb.cycle_id = cc.cycle_id
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             JOIN crops c
                ON cc.crop_id = c.crop_id
             WHERE hb.harvest_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [harvestId, userId]
        );

        if (harvestRows.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Harvest batch not found."
            });
        }

        const oldHarvest = harvestRows[0];

        // Validate harvest date against sowing date
        if (
            oldHarvest.sowing_date &&
            harvestDate < String(oldHarvest.sowing_date).slice(0, 10)
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Harvest date cannot be before sowing date."
            });
        }

        // The crop's configured unit cannot be changed
        const finalUnit = quantityUnit === undefined
            ? oldHarvest.quantity_unit
            : quantityUnit;

        if (
            typeof finalUnit !== "string" ||
            finalUnit.trim() !== oldHarvest.crop_quantity_unit
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: `This crop requires quantity unit: ${oldHarvest.crop_quantity_unit}.`
            });
        }
                // Validate optional fields
        if (
            qualityGrade !== undefined &&
            qualityGrade !== null &&
            (typeof qualityGrade !== "string" ||
                qualityGrade.trim().length > 30)
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Invalid quality grade."
            });
        }

        if (
            storageLocation !== undefined &&
            storageLocation !== null &&
            (typeof storageLocation !== "string" ||
                storageLocation.trim().length > 150)
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Invalid storage location."
            });
        }

        // Calculate saleable quantity using integer precision
        const toMilliUnits = (value) => {
            const [whole, fraction = ""] = String(value).split(".");
            return BigInt(whole) * 1000n +
                BigInt(fraction.padEnd(3, "0"));
        };

        const newSaleableQuantity =
            toMilliUnits(quantity) - toMilliUnits(damagedQuantity);

        // Find the quantity already sold from this harvest batch
        const [soldRows] = await connection.execute(
            `SELECT COALESCE(SUM(quantity_sold), 0) AS totalSold
             FROM sale_items
             WHERE harvest_id = ?`,
            [harvestId]
        );

        const totalSold = toMilliUnits(soldRows[0].totalSold);

        // Do not allow saleable quantity below already sold quantity
        if (newSaleableQuantity < totalSold) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Saleable quantity cannot be less than the quantity already sold.",
                alreadySold: String(soldRows[0].totalSold),
                requestedSaleableQuantity:
                    (Number(quantity) - Number(damagedQuantity)).toFixed(3)
            });
        }

        // Prepare updated values
        const finalQualityGrade =
            qualityGrade === undefined
                ? oldHarvest.quality_grade
                : qualityGrade === null
                    ? null
                    : qualityGrade.trim();

        const finalStorageLocation =
            storageLocation === undefined
                ? oldHarvest.storage_location
                : storageLocation === null
                    ? null
                    : storageLocation.trim();

        // Save old values for audit history
        const oldValues = {
            harvest_date: String(oldHarvest.harvest_date).slice(0, 10),
            quantity: String(oldHarvest.quantity),
            quantity_unit: oldHarvest.quantity_unit,
            quality_grade: oldHarvest.quality_grade,
            damaged_quantity: String(oldHarvest.damaged_quantity),
            storage_location: oldHarvest.storage_location
        };

        // Update harvest batch
        await connection.execute(
            `UPDATE harvest_batches
             SET harvest_date = ?,
                 quantity = ?,
                 quantity_unit = ?,
                 quality_grade = ?,
                 damaged_quantity = ?,
                 storage_location = ?
             WHERE harvest_id = ?`,
            [
                harvestDate,
                String(quantity),
                finalUnit.trim(),
                finalQualityGrade,
                String(damagedQuantity),
                finalStorageLocation,
                harvestId
            ]
        );

        // Save updated values in audit log
        const newValues = {
            harvest_date: harvestDate,
            quantity: String(quantity),
            quantity_unit: finalUnit.trim(),
            quality_grade: finalQualityGrade,
            damaged_quantity: String(damagedQuantity),
            storage_location: finalStorageLocation
        };

        await connection.execute(
            `INSERT INTO audit_logs (
                user_id,
                action,
                entity_type,
                entity_id,
                old_values,
                new_values
             )
             VALUES (?, 'UPDATE', 'harvest_batch', ?, ?, ?)`,
            [
                userId,
                harvestId,
                JSON.stringify(oldValues),
                JSON.stringify(newValues)
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(200).json({
            success: true,
            message: "Harvest batch updated successfully.",
            harvest: {
                harvestId: Number(harvestId),
                harvestDate,
                harvestedQuantity: String(quantity),
                damagedQuantity: String(damagedQuantity),
                saleableQuantity: (
                    Number(quantity) - Number(damagedQuantity)
                ).toFixed(3),
                alreadySold: String(soldRows[0].totalSold),
                quantityUnit: finalUnit.trim(),
                qualityGrade: finalQualityGrade,
                storageLocation: finalStorageLocation
            }
        });

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        console.error("Update harvest error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update harvest batch."
        });

    } finally {
        connection.release();
    }
}



module.exports = {
    addHarvest,
    getMyHarvests,
    getHarvestSummary,
    updateHarvest
};