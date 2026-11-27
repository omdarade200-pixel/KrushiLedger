
const db = require("../config/db");

const {
    generateOTP,
    hashOTP,
    verifyOTPHash,
    OTP_EXPIRY_MINUTES,
    MAX_OTP_ATTEMPTS
} = require("./otp.service");

// Generate and save OTP
async function saveOTP(mobileNumber) {
    const otp = generateOTP();
    const otpHash = hashOTP(otp);

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await connection.execute(
            `DELETE FROM otp_verifications
             WHERE mobile_number = ?
             AND verified_at IS NULL`,
            [mobileNumber]
        );

        await connection.execute(
            `INSERT INTO otp_verifications
             (mobile_number, otp_hash, expires_at)
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
            [mobileNumber, otpHash, OTP_EXPIRY_MINUTES]
        );

        await connection.commit();
        return otp;

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

// Verify OTP and create/find farmer in one transaction
async function verifyOTPAndAuthenticate(
    mobileNumber,
    enteredOTP,
    farmerData
) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [otpRows] = await connection.execute(
            `SELECT otp_id, otp_hash, attempts,
                    (expires_at > NOW()) AS is_valid_time
             FROM otp_verifications
             WHERE mobile_number = ?
             AND verified_at IS NULL
             ORDER BY created_at DESC, otp_id DESC
             LIMIT 1
             FOR UPDATE`,
            [mobileNumber]
        );

        if (otpRows.length === 0) {
            await connection.rollback();
            return {
                success: false,
                message: "OTP not found. Request a new OTP."
            };
        }

        const otpRecord = otpRows[0];

        if (!otpRecord.is_valid_time) {
            await connection.rollback();
            return {
                success: false,
                message: "OTP expired. Request a new OTP."
            };
        }

        if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
            await connection.rollback();
            return {
                success: false,
                message: "Maximum attempts reached. Request a new OTP."
            };
        }

        const isValid = verifyOTPHash(
            enteredOTP,
            otpRecord.otp_hash
        );

        if (!isValid) {
            await connection.execute(
                `UPDATE otp_verifications
                 SET attempts = attempts + 1
                 WHERE otp_id = ?`,
                [otpRecord.otp_id]
            );

            await connection.commit();

            return {
                success: false,
                message: "Incorrect OTP."
            };
        }

        // Find existing farmer
        const [users] = await connection.execute(
            `SELECT user_id, full_name, mobile_number,
                    is_active
             FROM users
             WHERE mobile_number = ?
             FOR UPDATE`,
            [mobileNumber]
        );

        let farmer;

        if (users.length > 0) {
            if (!users[0].is_active) {
                await connection.rollback();

                return {
                    success: false,
                    message: "Your account is inactive."
                };
            }

            farmer = users[0];

        } else {
            // Register new farmer
            const [insertResult] = await connection.execute(
                `INSERT INTO users
                 (full_name, mobile_number, preferred_language)
                 VALUES (?, ?, ?)`,
                [
                    farmerData.fullName,
                    mobileNumber,
                    farmerData.preferredLanguage
                ]
            );

            farmer = {
                user_id: insertResult.insertId,
                full_name: farmerData.fullName,
                mobile_number: mobileNumber
            };
        }

        // Mark OTP as verified
        await connection.execute(
            `UPDATE otp_verifications
             SET verified_at = NOW()
             WHERE otp_id = ?`,
            [otpRecord.otp_id]
        );

        await connection.commit();

        return {
            success: true,
            farmer: farmer
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

module.exports = {
    saveOTP,
    verifyOTPAndAuthenticate
};
