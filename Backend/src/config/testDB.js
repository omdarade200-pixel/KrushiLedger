
const db = require("./db");

async function testConnection() {
    try {
        const connection = await db.getConnection();

        console.log("MySQL Connected Successfully!");

        const [rows] = await connection.query(
            "SELECT DATABASE() AS databaseName"
        );

        console.log("Connected Database:", rows[0].databaseName);

        connection.release();
    } catch (error) {
        console.error("MySQL Connection Failed:", error.message);
    } finally {
        await db.end();
    }
}

testConnection();

