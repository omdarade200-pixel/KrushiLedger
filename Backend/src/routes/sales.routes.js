
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/auth.middleware");
const {
    createSale,
    addSaleItem,
    getMySales,
    addSaleDeduction,
    getSaleDetails,
    updateSale,
    voidSale
} = require("../controllers/sales.controller");

// Void / Cancel Sale
router.patch("/:saleId/void", authenticateToken, voidSale);

// Get all sales history
router.get("/", authenticateToken, getMySales);

// Create a new sale
router.post("/", authenticateToken, createSale);

// Get individual sale details
router.get("/:saleId", authenticateToken, getSaleDetails);

// Update sale
router.patch("/:saleId", authenticateToken, updateSale);

// Add item to sale
router.post("/:saleId/items", authenticateToken, addSaleItem);

// Add deduction to sale
router.post("/:saleId/deductions", authenticateToken, addSaleDeduction);

module.exports = router;
