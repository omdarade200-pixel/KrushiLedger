
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const {
    saveOTP,
    verifyOTPAndAuthenticate
} = require("../services/otpDatabase.service");

// Request OTP
async function requestOTP(req, res) {
    try {
        const {
            fullName,
            mobileNumber,
            preferredLanguage = "en"
        } = req.body;

        if (
            typeof mobileNumber !== "string" ||
            !/^[6-9]\d{9}$/.test(mobileNumber)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit Indian mobile number."
            });
        }

        if (
            fullName !== undefined &&
            (typeof fullName !== "string" ||
             fullName.trim().length < 2 ||
             fullName.trim().length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid full name."
            });
        }

        if (!["en", "mr", "hi"].includes(preferredLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Unsupported language."
            });
        }

        const [users] = await db.execute(
            `SELECT user_id, is_active
             FROM users
             WHERE mobile_number = ?`,
            [mobileNumber]
        );

        if (users.length > 0 && !users[0].is_active) {
            return res.status(403).json({
                success: false,
                message: "This account is inactive."
            });
        }

        if (
            users.length === 0 &&
            (!fullName || fullName.trim().length < 2)
        ) {
            return res.status(400).json({
                success: false,
                message: "Full name is required for registration."
            });
        }

        const otp = await saveOTP(mobileNumber);

        const response = {
            success: true,
            message: "OTP generated successfully.",
            expiresIn: 300
        };

        if (process.env.NODE_ENV !== "production") {
            response.developmentOTP = otp;
        }

        return res.status(200).json(response);

    } catch (error) {
        console.error("Request OTP error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to process OTP request."
        });
    }
}

// Verify OTP and register/login farmer
async function verifyOTPController(req, res) {
    try {
        const {
            mobileNumber,
            otp,
            fullName,
            preferredLanguage = "en"
        } = req.body;

        if (
            typeof mobileNumber !== "string" ||
            !/^[6-9]\d{9}$/.test(mobileNumber) ||
            typeof otp !== "string" ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid mobile number and 6-digit OTP."
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        if (!["en", "mr", "hi"].includes(preferredLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Unsupported language."
            });
        }

        // Check whether this is a new farmer
        const [users] = await db.execute(
            `SELECT user_id, full_name, is_active
             FROM users
             WHERE mobile_number = ?`,
            [mobileNumber]
        );

        if (users.length === 0) {
            if (
                typeof fullName !== "string" ||
                fullName.trim().length < 2 ||
                fullName.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid full name is required for registration."
                });
            }
        }

        if (users.length > 0 && !users[0].is_active) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive."
            });
        }

        // Verify OTP and authenticate farmer
        const result = await verifyOTPAndAuthenticate(
            mobileNumber,
            otp,
            {
                fullName: typeof fullName === "string"
                    ? fullName.trim()
                    : null,
                preferredLanguage
            }
        );

        if (!result.success) {
            return res.status(400).json(result);
        }

        const farmer = result.farmer;

        const token = jwt.sign(
            {
                userId: String(farmer.user_id),
                mobileNumber: farmer.mobile_number
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            farmer: {
                userId: farmer.user_id,
                fullName: farmer.full_name,
                mobileNumber: farmer.mobile_number
            }
        });

    } catch (error) {
        console.error("OTP verification error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to verify OTP."
        });
    }
}

module.exports = {
    requestOTP,
    verifyOTPController
};
