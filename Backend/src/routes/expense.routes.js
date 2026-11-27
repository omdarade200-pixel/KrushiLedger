const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth.middleware");

const {
    getExpenseCategories,
    addExpense,
    getMyExpenses,
    updateExpense,
    voidExpense,
    getExpenseSummary
} = require("../controllers/expense.controller");

// Get expense summary
router.get("/summary", authenticateToken, getExpenseSummary);

// Get all expenses of the logged-in farmer
router.get("/", authenticateToken, getMyExpenses);

// Add a new cultivation expense
router.post("/", authenticateToken, addExpense);

// Get all active expense categories
router.get("/categories", authenticateToken, getExpenseCategories);

router.put("/:expenseId", authenticateToken, updateExpense);

router.patch(
    "/:expenseId/void",
    authenticateToken,
    voidExpense
);
module.exports = router;