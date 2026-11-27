
const db = require("../config/db");

// Convert a quantity into integer milliunits to avoid floating-point errors.
const toMilliUnits = (value) => {
    const [whole, fraction = ""] = String(value).split(".");
    return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
};


// CREATE SALE
const createSale = async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const userId = req.user.userId;

        const {
            cycleId,
            buyerName,
            marketName,
            saleDate,
            transportCost = "0.00",
            notes
        } = req.body;

        // Validate cycle ID
        if (!Number.isInteger(Number(cycleId)) || Number(cycleId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid cycle ID is required."
            });
        }

        // Validate sale date
        if (
            typeof saleDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(saleDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Sale date must be in YYYY-MM-DD format."
            });
        }

        const parsedDate = new Date(`${saleDate}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== saleDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale date."
            });
        }

        // Validate transport cost
        if (
            typeof transportCost !== "string" &&
            typeof transportCost !== "number"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid transport cost."
            });
        }

        if (!/^\d{1,12}(\.\d{1,2})?$/.test(String(transportCost))) {
            return res.status(400).json({
                success: false,
                message: "Transport cost must be a non-negative amount with up to 2 decimal places."
            });
        }

        // Validate buyer name
        if (
            buyerName !== undefined &&
            buyerName !== null &&
            (typeof buyerName !== "string" || buyerName.length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Buyer name must not exceed 100 characters."
            });
        }

        // Validate market name
        if (
            marketName !== undefined &&
            marketName !== null &&
            (typeof marketName !== "string" || marketName.length > 150)
        ) {
            return res.status(400).json({
                success: false,
                message: "Market name must not exceed 150 characters."
            });
        }

        // Validate notes
        if (
            notes !== undefined &&
            notes !== null &&
            typeof notes !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Notes must be text."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Verify cycle ownership and retrieve formatted harvest date
        const [cycles] = await connection.query(
            `SELECT
                cc.cycle_id,
                cc.status,
                DATE_FORMAT(
                    cc.actual_harvest_date,
                    '%Y-%m-%d'
                ) AS actual_harvest_date
             FROM cultivation_cycles cc
             JOIN farm_plots fp ON cc.plot_id = fp.plot_id
             JOIN farms f ON fp.farm_id = f.farm_id
             WHERE cc.cycle_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [Number(cycleId), userId]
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

        if (!["active", "harvested", "completed"].includes(cycle.status)) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Sales can only be recorded for active or harvested cycles."
            });
        }

        // Sale date cannot be before actual harvest date
        if (
            cycle.actual_harvest_date &&
            saleDate < cycle.actual_harvest_date
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Sale date cannot be before the actual harvest date."
            });
        }

        // Create sale
        const [result] = await connection.query(
            `INSERT INTO sales
                (
                    cycle_id,
                    buyer_name,
                    market_name,
                    sale_date,
                    transport_cost,
                    notes
                )
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                Number(cycleId),
                buyerName?.trim() || null,
                marketName?.trim() || null,
                saleDate,
                String(transportCost),
                notes?.trim() || null
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Sale created successfully.",
            sale: {
                saleId: result.insertId,
                cycleId: Number(cycleId),
                buyerName: buyerName?.trim() || null,
                marketName: marketName?.trim() || null,
                saleDate,
                transportCost: String(transportCost),
                notes: notes?.trim() || null
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Create Sale Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create sale."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// ADD SALE ITEM
const addSaleItem = async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const userId = req.user.userId;
        const saleId = Number(req.params.saleId);

        const {
            harvestId,
            quantitySold,
            quantityUnit,
            pricePerUnit
        } = req.body;

        // Validate sale ID
        if (!Number.isSafeInteger(saleId) || saleId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale ID."
            });
        }

        // Validate harvest ID
        if (!Number.isSafeInteger(Number(harvestId)) || Number(harvestId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid harvest ID is required."
            });
        }

        // Validate sold quantity
        if (
            typeof quantitySold !== "string" ||
            !/^\d{1,11}(\.\d{1,3})?$/.test(quantitySold) ||
            Number(quantitySold) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sold quantity."
            });
        }

        // Validate price per unit
        if (
            typeof pricePerUnit !== "string" ||
            !/^\d{1,12}(\.\d{1,2})?$/.test(pricePerUnit)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price per unit."
            });
        }

        // Validate quantity unit
        if (
            typeof quantityUnit !== "string" ||
            quantityUnit.trim().length === 0 ||
            quantityUnit.length > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid quantity unit is required."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Verify sale ownership and lock the sale
        const [sales] = await connection.query(
            `SELECT
               s.sale_id,
             s.cycle_id,
             s.is_voided,
             DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS sale_date
             FROM sales s
             JOIN cultivation_cycles cc ON s.cycle_id = cc.cycle_id
             JOIN farm_plots fp ON cc.plot_id = fp.plot_id
             JOIN farms f ON fp.farm_id = f.farm_id
             WHERE s.sale_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [saleId, userId]
        );

        if (sales.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Sale not found."
            });
        }
        if (Number(sales[0].is_voided) === 1) {
    await connection.rollback();
    transactionStarted = false;

    return res.status(400).json({
        success: false,
        message: "Cannot add items to a voided sale."
    });
}

        // Lock and verify harvest batch
        const [harvests] = await connection.query(
            `SELECT
                hb.harvest_id,
                hb.cycle_id,
                DATE_FORMAT(
                    hb.harvest_date,
                    '%Y-%m-%d'
                ) AS harvest_date,
                hb.quantity,
                hb.damaged_quantity,
                hb.quantity_unit
             FROM harvest_batches hb
             JOIN cultivation_cycles cc ON hb.cycle_id = cc.cycle_id
             JOIN farm_plots fp ON cc.plot_id = fp.plot_id
             JOIN farms f ON fp.farm_id = f.farm_id
             WHERE hb.harvest_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [Number(harvestId), userId]
        );

        if (harvests.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Harvest batch not found."
            });
        }

        const sale = sales[0];
        const harvest = harvests[0];

        // Ensure harvest belongs to the same cultivation cycle
        if (Number(sale.cycle_id) !== Number(harvest.cycle_id)) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Harvest batch does not belong to this sale's cultivation cycle."
            });
        }

        // Compare normalized YYYY-MM-DD dates
        if (sale.sale_date < harvest.harvest_date) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Sale date cannot be before harvest date."
            });
        }

        // Ensure quantity units match
        if (quantityUnit.trim() !== harvest.quantity_unit) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: `Quantity unit must be ${harvest.quantity_unit}.`
            });
        }

        // Calculate already sold quantity
        const [soldRows] = await connection.query(
          `SELECT
         COALESCE(SUM(si.quantity_sold), 0) AS total_sold
          FROM sale_items si
         INNER JOIN sales s
         ON si.sale_id = s.sale_id
         WHERE si.harvest_id = ?
         AND s.is_voided = 0`,
         [Number(harvestId)]
);

        const harvested = toMilliUnits(harvest.quantity);
        const damaged = toMilliUnits(harvest.damaged_quantity);
        const alreadySold = toMilliUnits(soldRows[0].total_sold);

        const saleable = harvested - damaged;
        const available = saleable - alreadySold;
        const requested = toMilliUnits(quantitySold);

        // Prevent selling more than available quantity
        if (requested > available) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Sold quantity exceeds available harvest quantity.",
                availableQuantity: (Number(available) / 1000).toFixed(3)
            });
        }

        // Insert sale item
        const [result] = await connection.query(
            `INSERT INTO sale_items
                (
                    sale_id,
                    harvest_id,
                    quantity_sold,
                    quantity_unit,
                    price_per_unit
                )
             VALUES (?, ?, ?, ?, ?)`,
            [
                saleId,
                Number(harvestId),
                quantitySold,
                quantityUnit.trim(),
                pricePerUnit
            ]
        );

        // Record audit log
        await connection.query(
            `INSERT INTO audit_logs
                (
                    user_id,
                    action,
                    entity_type,
                    entity_id,
                    old_values,
                    new_values
                )
             VALUES (?, 'CREATE', 'sale_item', ?, NULL, ?)`,
            [
                userId,
                result.insertId,
                JSON.stringify({
                    sale_id: saleId,
                    harvest_id: Number(harvestId),
                    quantity_sold: quantitySold,
                    quantity_unit: quantityUnit.trim(),
                    price_per_unit: pricePerUnit
                })
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Sale item added successfully.",
            saleItem: {
                saleItemId: result.insertId,
                saleId,
                harvestId: Number(harvestId),
                quantitySold,
                quantityUnit: quantityUnit.trim(),
                pricePerUnit,
                availableQuantityAfterSale:
                    (Number(available - requested) / 1000).toFixed(3)
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Add Sale Item Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add sale item."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// GET MY SALES HISTORY

const getMySales = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [sales] = await db.query(
            `SELECT
                s.sale_id,
                s.cycle_id,
                s.buyer_name,
                s.market_name,
                DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS sale_date,
                s.transport_cost,
                s.notes,

                s.is_voided,
                s.voided_at,
                s.void_reason,

                COALESCE(
                    SUM(
                        CASE
                            WHEN s.is_voided = 0
                            THEN si.quantity_sold
                            ELSE 0
                        END
                    ), 0
                ) AS total_quantity_sold,

                COALESCE(
                    SUM(
                        CASE
                            WHEN s.is_voided = 0
                            THEN si.quantity_sold * si.price_per_unit
                            ELSE 0
                        END
                    ), 0
                ) AS gross_revenue,

                CASE
                    WHEN s.is_voided = 0
                    THEN COALESCE(d.total_deductions, 0)
                    ELSE 0
                END AS total_deductions,

                CASE
                    WHEN s.is_voided = 0
                    THEN
                        COALESCE(
                            SUM(si.quantity_sold * si.price_per_unit),
                            0
                        ) - COALESCE(d.total_deductions, 0)
                    ELSE 0
                END AS net_revenue

             FROM sales s

             JOIN cultivation_cycles cc
                ON s.cycle_id = cc.cycle_id

             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id

             JOIN farms f
                ON fp.farm_id = f.farm_id

             LEFT JOIN sale_items si
                ON s.sale_id = si.sale_id

             LEFT JOIN (
                SELECT
                    sale_id,
                    SUM(amount) AS total_deductions
                FROM sale_deductions
                GROUP BY sale_id
             ) d
                ON s.sale_id = d.sale_id

             WHERE f.user_id = ?

             GROUP BY
                s.sale_id,
                s.cycle_id,
                s.buyer_name,
                s.market_name,
                s.sale_date,
                s.transport_cost,
                s.notes,
                s.is_voided,
                s.voided_at,
                s.void_reason,
                d.total_deductions

             ORDER BY s.sale_date DESC, s.sale_id DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            totalSales: sales.length,
            sales
        });

    } catch (error) {
        console.error("Get Sales History Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales history."
        });
    }
};




const addSaleDeduction = async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const userId = req.user.userId;
        const saleId = Number(req.params.saleId);

        const {
            deductionType,
            amount,
            description
        } = req.body;

        // Validate sale ID
        if (!Number.isSafeInteger(saleId) || saleId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale ID."
            });
        }

        // Validate deduction type
        if (
            typeof deductionType !== "string" ||
            deductionType.trim().length === 0 ||
            deductionType.trim().length > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Deduction type is required and must not exceed 50 characters."
            });
        }

        // Validate amount
        if (
            (typeof amount !== "string" && typeof amount !== "number") ||
            !/^\d{1,12}(\.\d{1,2})?$/.test(String(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Deduction amount must be greater than zero and have up to 2 decimal places."
            });
        }

        // Validate description
        if (
            description !== undefined &&
            description !== null &&
            (typeof description !== "string" || description.length > 255)
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must not exceed 255 characters."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Verify sale ownership and lock the sale
        const [sales] = await connection.query(
            `SELECT
                s.sale_id,
                s.is_voided
             FROM sales s
             JOIN cultivation_cycles cc
                ON s.cycle_id = cc.cycle_id
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             WHERE s.sale_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [saleId, userId]
        );

        if (sales.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Sale not found."
            });
        }

        // Prevent deductions on voided sales
        if (Number(sales[0].is_voided) === 1) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Cannot add deductions to a voided sale."
            });
        }

        // Insert deduction
        const [result] = await connection.query(
            `INSERT INTO sale_deductions
                (
                    sale_id,
                    deduction_type,
                    amount,
                    description
                )
             VALUES (?, ?, ?, ?)`,
            [
                saleId,
                deductionType.trim(),
                String(amount),
                description?.trim() || null
            ]
        );

        // Record audit log
        await connection.query(
            `INSERT INTO audit_logs
                (
                    user_id,
                    action,
                    entity_type,
                    entity_id,
                    old_values,
                    new_values
                )
             VALUES (?, 'CREATE', 'sale_deduction', ?, NULL, ?)`,
            [
                userId,
                result.insertId,
                JSON.stringify({
                    sale_id: saleId,
                    deduction_type: deductionType.trim(),
                    amount: String(amount),
                    description: description?.trim() || null
                })
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Sale deduction added successfully.",
            deduction: {
                deductionId: result.insertId,
                saleId,
                deductionType: deductionType.trim(),
                amount: String(amount),
                description: description?.trim() || null
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Add Sale Deduction Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add sale deduction."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};



const getSaleDetails = async (req, res) => {
    try {
        const userId = req.user.userId;
        const saleId = Number(req.params.saleId);

        // Validate sale ID
        if (!Number.isSafeInteger(saleId) || saleId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale ID."
            });
        }

        // Get sale information and financial summary
        const [sales] = await db.query(
            `SELECT
                s.sale_id,
                s.cycle_id,
                s.buyer_name,
                s.market_name,
                DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS sale_date,
                s.transport_cost,
                s.notes,

                s.is_voided,
                s.voided_at,
                s.void_reason,

                CASE
                    WHEN s.is_voided = 0
                    THEN COALESCE(items.total_quantity_sold, 0)
                    ELSE 0
                END AS total_quantity_sold,

                CASE
                    WHEN s.is_voided = 0
                    THEN COALESCE(items.gross_revenue, 0)
                    ELSE 0
                END AS gross_revenue,

                CASE
                    WHEN s.is_voided = 0
                    THEN COALESCE(deductions.total_deductions, 0)
                    ELSE 0
                END AS total_deductions,

                CASE
                    WHEN s.is_voided = 0
                    THEN
                        COALESCE(items.gross_revenue, 0)
                        - COALESCE(deductions.total_deductions, 0)
                    ELSE 0
                END AS net_revenue

             FROM sales s

             JOIN cultivation_cycles cc
                ON s.cycle_id = cc.cycle_id

             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id

             JOIN farms f
                ON fp.farm_id = f.farm_id

             LEFT JOIN (
                SELECT
                    sale_id,
                    SUM(quantity_sold) AS total_quantity_sold,
                    SUM(quantity_sold * price_per_unit)
                        AS gross_revenue
                FROM sale_items
                GROUP BY sale_id
             ) items
                ON s.sale_id = items.sale_id

             LEFT JOIN (
                SELECT
                    sale_id,
                    SUM(amount) AS total_deductions
                FROM sale_deductions
                GROUP BY sale_id
             ) deductions
                ON s.sale_id = deductions.sale_id

             WHERE s.sale_id = ?
               AND f.user_id = ?`,
            [saleId, userId]
        );

        if (sales.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Sale not found."
            });
        }

        // Get individual sold items (preserve historical records)
        const [items] = await db.query(
            `SELECT
                si.sale_item_id,
                si.harvest_id,
                hb.batch_number,
                DATE_FORMAT(hb.harvest_date, '%Y-%m-%d')
                    AS harvest_date,
                si.quantity_sold,
                si.quantity_unit,
                si.price_per_unit,
                (si.quantity_sold * si.price_per_unit)
                    AS gross_amount

             FROM sale_items si

             JOIN harvest_batches hb
                ON si.harvest_id = hb.harvest_id

             WHERE si.sale_id = ?
             ORDER BY si.sale_item_id ASC`,
            [saleId]
        );

        // Get individual deductions (preserve historical records)
        const [deductions] = await db.query(
            `SELECT
                deduction_id,
                deduction_type,
                amount,
                description,
                created_at
             FROM sale_deductions
             WHERE sale_id = ?
             ORDER BY deduction_id ASC`,
            [saleId]
        );

        return res.status(200).json({
            success: true,
            sale: sales[0],
            items,
            deductions
        });

    } catch (error) {
        console.error("Get Sale Details Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sale details."
        });
    }
};


const updateSale = async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const userId = req.user.userId;
        const saleId = Number(req.params.saleId);

        const {
            buyerName,
            marketName,
            saleDate,
            transportCost,
            notes
        } = req.body;

        // Validate sale ID
        if (!Number.isSafeInteger(saleId) || saleId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale ID."
            });
        }

        // At least one field must be provided
        const allowedFields = [
            "buyerName",
            "marketName",
            "saleDate",
            "transportCost",
            "notes"
        ];

        if (!allowedFields.some(field =>
            Object.prototype.hasOwnProperty.call(req.body, field)
        )) {
            return res.status(400).json({
                success: false,
                message: "Provide at least one field to update."
            });
        }

        // Validate buyer name
        if (
            buyerName !== undefined &&
            buyerName !== null &&
            (typeof buyerName !== "string" || buyerName.length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Buyer name must not exceed 100 characters."
            });
        }

        // Validate market name
        if (
            marketName !== undefined &&
            marketName !== null &&
            (typeof marketName !== "string" || marketName.length > 150)
        ) {
            return res.status(400).json({
                success: false,
                message: "Market name must not exceed 150 characters."
            });
        }

        // Validate notes
        if (
            notes !== undefined &&
            notes !== null &&
            typeof notes !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Notes must be text."
            });
        }

        // Validate sale date
        if (saleDate !== undefined) {
            if (
                typeof saleDate !== "string" ||
                !/^\d{4}-\d{2}-\d{2}$/.test(saleDate)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Sale date must be in YYYY-MM-DD format."
                });
            }

            const parsedDate = new Date(`${saleDate}T00:00:00Z`);

            if (
                Number.isNaN(parsedDate.getTime()) ||
                parsedDate.toISOString().slice(0, 10) !== saleDate
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid sale date."
                });
            }
        }

        // Validate transport cost
        if (transportCost !== undefined) {
            if (
                (typeof transportCost !== "string" &&
                    typeof transportCost !== "number") ||
                !/^\d{1,12}(\.\d{1,2})?$/.test(String(transportCost))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Transport cost must be non-negative with up to 2 decimal places."
                });
            }
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Find and lock sale while verifying ownership
        const [sales] = await connection.query(
            `SELECT
                s.sale_id,
                s.cycle_id,
                s.buyer_name,
                s.market_name,
                DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS sale_date,
                s.transport_cost,
                s.notes,
                s.is_voided
             FROM sales s
             JOIN cultivation_cycles cc
                ON s.cycle_id = cc.cycle_id
             JOIN farm_plots fp
                ON cc.plot_id = fp.plot_id
             JOIN farms f
                ON fp.farm_id = f.farm_id
             WHERE s.sale_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [saleId, userId]
        );

        if (sales.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Sale not found."
            });
        }

        const oldSale = sales[0];
        // Prevent updating a voided sale
if (Number(oldSale.is_voided) === 1) {
    await connection.rollback();
    transactionStarted = false;

    return res.status(400).json({
        success: false,
        message: "Voided sales cannot be updated."
    });
}

        // Prepare updated values
        const updatedSale = {
            buyer_name:
                buyerName === undefined
                    ? oldSale.buyer_name
                    : buyerName?.trim() || null,

            market_name:
                marketName === undefined
                    ? oldSale.market_name
                    : marketName?.trim() || null,

            sale_date:
                saleDate === undefined
                    ? oldSale.sale_date
                    : saleDate,

            transport_cost:
                transportCost === undefined
                    ? oldSale.transport_cost
                    : String(transportCost),

            notes:
                notes === undefined
                    ? oldSale.notes
                    : notes?.trim() || null
        };

        // Ensure sale date is not before any linked harvest batch
        const [harvestDates] = await connection.query(
            `SELECT
                DATE_FORMAT(
                    MAX(hb.harvest_date),
                    '%Y-%m-%d'
                ) AS latest_harvest_date
             FROM sale_items si
             JOIN harvest_batches hb
                ON si.harvest_id = hb.harvest_id
             WHERE si.sale_id = ?`,
            [saleId]
        );

        const latestHarvestDate =
            harvestDates[0].latest_harvest_date;

        if (
            latestHarvestDate &&
            updatedSale.sale_date < latestHarvestDate
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Sale date cannot be before the harvest date of its sold batches.",
                latestHarvestDate
            });
        }

        // Update sale
        await connection.query(
            `UPDATE sales
             SET
                buyer_name = ?,
                market_name = ?,
                sale_date = ?,
                transport_cost = ?,
                notes = ?
             WHERE sale_id = ?`,
            [
                updatedSale.buyer_name,
                updatedSale.market_name,
                updatedSale.sale_date,
                updatedSale.transport_cost,
                updatedSale.notes,
                saleId
            ]
        );

        // Record audit log
        await connection.query(
            `INSERT INTO audit_logs
                (
                    user_id,
                    action,
                    entity_type,
                    entity_id,
                    old_values,
                    new_values
                )
             VALUES (?, 'UPDATE', 'sale', ?, ?, ?)`,
            [
                userId,
                saleId,
                JSON.stringify(oldSale),
                JSON.stringify(updatedSale)
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(200).json({
            success: true,
            message: "Sale updated successfully.",
            sale: {
                saleId,
                ...updatedSale
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Update Sale Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update sale."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// VOID / CANCEL SALE
const voidSale = async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const userId = req.user.userId;
        const saleId = Number(req.params.saleId);
        const { voidReason } = req.body;

        if (!Number.isSafeInteger(saleId) || saleId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale ID."
            });
        }

        if (
            typeof voidReason !== "string" ||
            voidReason.trim().length === 0 ||
            voidReason.trim().length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A void reason is required and must not exceed 255 characters."
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        // Verify sale ownership and lock the sale.
       const [sales] = await connection.query(
    `SELECT
        s.sale_id,
        s.cycle_id,
        s.buyer_name,
        s.market_name,
        DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS sale_date,
        s.transport_cost,
        s.notes,
        s.is_voided
     FROM sales s
     JOIN cultivation_cycles cc
        ON s.cycle_id = cc.cycle_id
     JOIN farm_plots fp
        ON cc.plot_id = fp.plot_id
     JOIN farms f
        ON fp.farm_id = f.farm_id
     WHERE s.sale_id = ?
       AND f.user_id = ?
     FOR UPDATE`,
    [saleId, userId]
);
        if (sales.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Sale not found."
            });
        }
        


        const sale = sales[0];

        if (Number(sale.is_voided) === 1) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This sale has already been voided."
            });
        }

        // Lock related harvest batches.
        await connection.query(
            `SELECT hb.harvest_id
             FROM harvest_batches hb
             INNER JOIN sale_items si
                ON si.harvest_id = hb.harvest_id
             WHERE si.sale_id = ?
             ORDER BY hb.harvest_id
             FOR UPDATE`,
            [saleId]
        );

        // Preserve original sale items for audit history.
        const [saleItems] = await connection.query(
            `SELECT
                sale_item_id,
                harvest_id,
                quantity_sold,
                quantity_unit,
                price_per_unit
             FROM sale_items
             WHERE sale_id = ?
             ORDER BY sale_item_id`,
            [saleId]
        );

        const oldValues = {
            ...sale,
            sale_items: saleItems
        };

        // Void the sale without deleting financial records.
        await connection.query(
            `UPDATE sales
             SET is_voided = 1,
                 voided_at = NOW(),
                 void_reason = ?
             WHERE sale_id = ?`,
            [voidReason.trim(), saleId]
        );

        const [updatedRows] = await connection.query(
            `SELECT
                is_voided,
                DATE_FORMAT(
                    voided_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS voided_at,
                void_reason
             FROM sales
             WHERE sale_id = ?`,
            [saleId]
        );

        const newValues = {
            is_voided: updatedRows[0].is_voided,
            voided_at: updatedRows[0].voided_at,
            void_reason: updatedRows[0].void_reason,
            sale_items: saleItems
        };

        // Record cancellation in audit logs.
        await connection.query(
            `INSERT INTO audit_logs
                (
                    user_id,
                    action,
                    entity_type,
                    entity_id,
                    old_values,
                    new_values
                )
             VALUES (?, 'VOID', 'sale', ?, ?, ?)`,
            [
                userId,
                saleId,
                JSON.stringify(oldValues),
                JSON.stringify(newValues)
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(200).json({
            success: true,
            message: "Sale voided successfully. Its sold quantity is available again.",
            sale: {
                saleId,
                isVoided: true,
                voidedAt: updatedRows[0].voided_at,
                voidReason: updatedRows[0].void_reason
            }
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Void Sale Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to void sale."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

module.exports = {
    createSale,
    addSaleItem,
    getMySales,
    addSaleDeduction,
    getSaleDetails,
    updateSale,
    voidSale
};
