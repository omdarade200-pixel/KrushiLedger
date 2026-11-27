
const crypto = require("crypto");

const OTP_EXPIRY_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 5;

// Generate a cryptographically secure 6-digit OTP
function generateOTP() {
    return crypto.randomInt(100000, 1000000).toString();
}

// Hash OTP using SHA-256 and a server-side secret
function hashOTP(otp) {
    const secret = process.env.OTP_SECRET;

    if (!secret) {
        throw new Error("OTP_SECRET is not configured");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(otp)
        .digest("hex");
}

// Compare hashes safely
function verifyOTPHash(otp, storedHash) {
    const inputHash = Buffer.from(hashOTP(otp), "hex");
    const savedHash = Buffer.from(storedHash, "hex");

    return (
        inputHash.length === savedHash.length &&
        crypto.timingSafeEqual(inputHash, savedHash)
    );
}

module.exports = {
    generateOTP,
    hashOTP,
    verifyOTPHash,
    OTP_EXPIRY_MINUTES,
    MAX_OTP_ATTEMPTS
};
