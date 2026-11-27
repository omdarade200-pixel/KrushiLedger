const db = require("../config/db");

// Get all active expense categories
async function getExpenseCategories(req, res) {
    try {
        const [categories] = await db.execute(
            `SELECT
                category_id,
                name_en,
                name_mr,
                name_hi
             FROM expense_categories
             WHERE is_active = 1
             ORDER BY category_id ASC`
        );

        return res.status(200).json({
            success: true,
            totalCategories: categories.length,
            categories
        });

    } catch (error) {
        console.error("Get expense categories error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch expense categories."
        });
    }
}

// Add a new cultivation expense
async function addExpense(req, res) {
    try {
        const userId = req.user.userId;

        const {
            cycleId,
            categoryId,
            description,
            amount,
            expenseDate,
            quantity,
            quantityUnit
        } = req.body;

        // Validate required fields
        if (
            !cycleId ||
            !categoryId ||
            amount === undefined ||
            !expenseDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Cycle, category, amount and expense date are required."
            });
        }

        // Validate IDs
        if (
            !Number.isInteger(Number(cycleId)) ||
            Number(cycleId) <= 0 ||
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid cycle ID or category ID."
            });
        }

        // Validate amount: DECIMAL(14,2)
        if (
            typeof amount !== "string" &&
            typeof amount !== "number"
        ) {
            return res.status(400).json({
                success: false,
                message: "Amount must be a valid number."
            });
        }

        if (!/^\d{1,12}(\.\d{1,2})?$/.test(String(amount)) ||
            Number(amount) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Amount must be positive and have at most 2 decimal places."
            });
        }

        // Validate expense date
        if (
            typeof expenseDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Expense date must use YYYY-MM-DD format."
            });
        }

        const parsedDate = new Date(`${expenseDate}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== expenseDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid expense date."
            });
        }

        // Validate optional description
        if (
            description !== undefined &&
            description !== null &&
            (
                typeof description !== "string" ||
                description.length > 255
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must not exceed 255 characters."
            });
        }

        // Quantity and unit must be provided together
        if (
            (quantity === undefined || quantity === null) !==
            (quantityUnit === undefined || quantityUnit === null)
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity and quantity unit must be provided together."
            });
        }

        if (quantity !== undefined && quantity !== null) {
            if (
                !/^\d{1,11}(\.\d{1,3})?$/.test(String(quantity)) ||
                Number(quantity) <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Quantity must be positive and have at most 3 decimal places."
                });
            }

            if (
                typeof quantityUnit !== "string" ||
                quantityUnit.trim().length === 0 ||
                quantityUnit.length > 20
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid quantity unit."
                });
            }
        }

        // Verify that the cultivation cycle belongs to this farmer
        const [cycles] = await db.execute(
            `SELECT cc.cycle_id
             FROM cultivation_cycles cc
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE cc.cycle_id = ?
               AND f.user_id = ?`,
            [cycleId, userId]
        );

        if (cycles.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Cultivation cycle not found."
            });
        }

        // Verify expense category
        const [categories] = await db.execute(
            `SELECT category_id
             FROM expense_categories
             WHERE category_id = ?
               AND is_active = 1`,
            [categoryId]
        );

        if (categories.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or inactive expense category."
            });
        }

        // Insert expense
        const [result] = await db.execute(
            `INSERT INTO cultivation_expenses
             (
                cycle_id,
                category_id,
                description,
                amount,
                expense_date,
                quantity,
                quantity_unit
             )
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                cycleId,
                categoryId,
                description?.trim() || null,
                amount,
                expenseDate,
                quantity ?? null,
                quantityUnit?.trim() || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Expense added successfully.",
            expenseId: result.insertId
        });

    } catch (error) {
        console.error("Add expense error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add expense."
        });
    }
}

// Get all expenses of the logged-in farmer
async function getMyExpenses(req, res) {
    try {
        const userId = req.user.userId;
        const { cycleId } = req.query;

        const [expenses] = await db.execute(
            `SELECT
                e.expense_id,
                e.cycle_id,
                c.name_en AS category_name_en,
                c.name_mr AS category_name_mr,
                c.name_hi AS category_name_hi,
                e.description,
                e.amount,
                e.expense_date,
                e.quantity,
                e.quantity_unit,
                cr.name_en AS crop_name,
                cc.season_name,
                cc.season_year
             FROM cultivation_expenses e
             INNER JOIN expense_categories c
                ON e.category_id = c.category_id
             INNER JOIN cultivation_cycles cc
                ON e.cycle_id = cc.cycle_id
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             INNER JOIN crops cr
                ON cc.crop_id = cr.crop_id
             WHERE f.user_id = ?
             AND e.is_voided = 0
             AND (? IS NULL OR cc.cycle_id = ?)
             ORDER BY e.expense_date DESC, e.expense_id DESC`,
            [
    userId,
    cycleId || null,
    cycleId || null
]
        );

        return res.status(200).json({
            success: true,
            totalExpenses: expenses.length,
            expenses
        });

    } catch (error) {
        console.error("Get expenses error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch expenses."
        });
    }
}


async function updateExpense(req, res) {
    const connection = await db.getConnection();

    try {
        const userId = req.user.userId;
        const expenseId = req.params.expenseId;

        const {
            categoryId,
            description,
            amount,
            expenseDate,
            quantity,
            quantityUnit
        } = req.body;

        // Validate expense ID
        if (!/^\d+$/.test(expenseId) || Number(expenseId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid expense ID."
            });
        }

        // Validate required fields
        if (
            !categoryId ||
            amount === undefined ||
            !expenseDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Category, amount and expense date are required."
            });
        }

        // Validate category ID
        if (
            !Number.isInteger(Number(categoryId)) ||
            Number(categoryId) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID."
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
                message: "Amount must be positive with at most 2 decimal places."
            });
        }

        // Validate expense date format
        if (
            typeof expenseDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Expense date must use YYYY-MM-DD format."
            });
        }

        const parsedDate = new Date(`${expenseDate}T00:00:00Z`);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== expenseDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid expense date."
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

        // Quantity and unit must be provided together
        if (
            (quantity === undefined || quantity === null) !==
            (quantityUnit === undefined || quantityUnit === null)
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity and quantity unit must be provided together."
            });
        }

        // Validate quantity
        if (quantity !== undefined && quantity !== null) {
            if (
                !/^\d{1,11}(\.\d{1,3})?$/.test(String(quantity)) ||
                Number(quantity) <= 0 ||
                typeof quantityUnit !== "string" ||
                quantityUnit.trim().length === 0 ||
                quantityUnit.length > 20
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid quantity or quantity unit."
                });
            }
        }

        await connection.beginTransaction();

        // Get expense and verify ownership
        const [existingRows] = await connection.execute(
            `SELECT
                e.expense_id,
                e.cycle_id,
                e.category_id,
                e.description,
                e.amount,
                e.expense_date,
                e.quantity,
                e.quantity_unit,
                e.is_voided
             FROM cultivation_expenses e
             INNER JOIN cultivation_cycles cc
                ON e.cycle_id = cc.cycle_id
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE e.expense_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [expenseId, userId]
        );

        if (existingRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Expense not found."
            });
        }

        const oldValues = existingRows[0];

        // Prevent updating voided expenses
        if (Number(oldValues.is_voided) === 1) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Voided expenses cannot be updated."
            });
        }

        // Verify expense category
        const [categories] = await connection.execute(
            `SELECT category_id
             FROM expense_categories
             WHERE category_id = ?
               AND is_active = 1`,
            [categoryId]
        );

        if (categories.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Invalid or inactive expense category."
            });
        }

        // Prepare new values
        const newValues = {
            category_id: Number(categoryId),
            description: description?.trim() || null,
            amount: String(amount),
            expense_date: expenseDate,
            quantity: quantity ?? null,
            quantity_unit: quantityUnit?.trim() || null
        };

        // Update expense
        await connection.execute(
            `UPDATE cultivation_expenses
             SET category_id = ?,
                 description = ?,
                 amount = ?,
                 expense_date = ?,
                 quantity = ?,
                 quantity_unit = ?
             WHERE expense_id = ?`,
            [
                newValues.category_id,
                newValues.description,
                newValues.amount,
                newValues.expense_date,
                newValues.quantity,
                newValues.quantity_unit,
                expenseId
            ]
        );

        // Save audit log
        await connection.execute(
            `INSERT INTO audit_logs
             (
                user_id,
                action,
                entity_type,
                entity_id,
                old_values,
                new_values
             )
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                userId,
                "UPDATE",
                "cultivation_expense",
                expenseId,
                JSON.stringify(oldValues),
                JSON.stringify(newValues)
            ]
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: "Expense updated successfully.",
            expenseId: Number(expenseId)
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update expense error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update expense."
        });

    } finally {
        connection.release();
    }
}



async function voidExpense(req, res) {
    let connection;
    let transactionStarted = false;

    try {
        connection = await db.getConnection();

        const userId = req.user.userId;
        const expenseId = req.params.expenseId;
        const { reason } = req.body;

        // Validate expense ID
        if (!/^\d+$/.test(expenseId) || Number(expenseId) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid expense ID."
            });
        }

        // Validate cancellation reason
        if (
            typeof reason !== "string" ||
            reason.trim().length === 0 ||
            reason.trim().length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A cancellation reason is required (maximum 255 characters)."
            });
        }

        await connection.beginTransaction();
        transactionStarted = true;

        // Verify ownership and lock the expense
        const [expenses] = await connection.execute(
            `SELECT
                e.expense_id,
                e.cycle_id,
                e.category_id,
                e.description,
                e.amount,
                e.expense_date,
                e.quantity,
                e.quantity_unit,
                e.is_voided,
                e.voided_at,
                e.void_reason
             FROM cultivation_expenses e
             INNER JOIN cultivation_cycles cc
                ON e.cycle_id = cc.cycle_id
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE e.expense_id = ?
               AND f.user_id = ?
             FOR UPDATE`,
            [expenseId, userId]
        );

        if (expenses.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Expense not found."
            });
        }

        const oldValues = expenses[0];

        // Prevent repeated cancellation
        if (oldValues.is_voided === 1) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "This expense is already cancelled."
            });
        }

        // Mark expense as cancelled
        await connection.execute(
            `UPDATE cultivation_expenses
             SET is_voided = 1,
                 voided_at = CURRENT_TIMESTAMP,
                 void_reason = ?
             WHERE expense_id = ?`,
            [reason.trim(), expenseId]
        );

        const newValues = {
            ...oldValues,
            is_voided: 1,
            voided_at: new Date().toISOString(),
            void_reason: reason.trim()
        };

        // Record cancellation in audit logs
        await connection.execute(
            `INSERT INTO audit_logs
             (
                user_id,
                action,
                entity_type,
                entity_id,
                old_values,
                new_values
             )
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                userId,
                "VOID",
                "cultivation_expense",
                expenseId,
                JSON.stringify(oldValues),
                JSON.stringify(newValues)
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(200).json({
            success: true,
            message: "Expense cancelled successfully.",
            expenseId: Number(expenseId)
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Void expense error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to cancel expense."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
}



// Get expense summary of the logged-in farmer
async function getExpenseSummary(req, res) {
    try {
        const userId = req.user.userId;
        const { cycleId } = req.query;

        // Calculate total expenses
        const [totalResult] = await db.execute(
            `SELECT
                COUNT(e.expense_id) AS totalExpenseCount,
                COALESCE(SUM(e.amount), 0.00) AS totalExpenses
             FROM cultivation_expenses e
             INNER JOIN cultivation_cycles cc
                ON e.cycle_id = cc.cycle_id
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE f.user_id = ?
             AND e.is_voided = 0`,
            [userId]
        );

        // Calculate expenses category-wise
        const [categorySummary] = await db.execute(
            `SELECT
                c.category_id,
                c.name_en,
                c.name_mr,
                c.name_hi,
                COUNT(e.expense_id) AS expenseCount,
                SUM(e.amount) AS totalAmount
             FROM cultivation_expenses e
             INNER JOIN expense_categories c
                ON e.category_id = c.category_id
             INNER JOIN cultivation_cycles cc
                ON e.cycle_id = cc.cycle_id
             INNER JOIN farm_plots p
                ON cc.plot_id = p.plot_id
             INNER JOIN farms f
                ON p.farm_id = f.farm_id
             WHERE f.user_id = ?
             AND e.is_voided = 0
             GROUP BY
                c.category_id,
                c.name_en,
                c.name_mr,
                c.name_hi
             ORDER BY totalAmount DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            currency: "INR",
            summary: {
                totalExpenseCount: totalResult[0].totalExpenseCount,
                totalExpenses: totalResult[0].totalExpenses
            },
            categorySummary
        });

    } catch (error) {
        console.error("Expense summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate expense summary."
        });
    }
}
module.exports = {
    getExpenseCategories,
    addExpense,
    getMyExpenses,
    updateExpense,
    voidExpense,
    getExpenseSummary
};