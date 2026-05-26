const mysql = require('mysql2/promise');

const db = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "", // Your MySQL password
    database: "style_pos_pro",
    port: 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test connection
(async () => {
    try {
        const connection = await db.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.log('Please check:');
        console.log('1. MySQL server is running');
        console.log('2. Database "style_pos_pro" exists');
        console.log('3. Credentials are correct');
    }
})();

module.exports = db;