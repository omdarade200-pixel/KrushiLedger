
const express = require("express");
const router = express.Router();

const {
    requestOTP,
    verifyOTPController
} = require("../controllers/auth.controller");

// Request OTP
router.post("/request-otp", requestOTP);

// Verify OTP and login/register farmer
router.post("/verify-otp", verifyOTPController);

module.exports = router;
