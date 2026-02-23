// server/db.js — Hardened database connection
const mysql = require('mysql2');
const dotenv = require('dotenv');
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const poolConfig = {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,
};

// Enable SSL for Azure MySQL in production
if (isProduction && process.env.DB_SSL !== 'false') {
  poolConfig.ssl = { rejectUnauthorized: true };
}

const db = mysql.createPool(poolConfig);

db.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
  } else {
    console.log(`✅ Connected to MySQL Database [${isProduction ? 'production' : 'development'}]`);
    connection.release();
  }
});

module.exports = db.promise();