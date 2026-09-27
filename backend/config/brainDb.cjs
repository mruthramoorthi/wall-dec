require('dotenv').config();
const mysql = require('mysql2/promise');

const brainPool = mysql.createPool({
  host: process.env.BRAIN_DB_HOST || process.env.DB_HOST || 'localhost',
  user: process.env.BRAIN_DB_USER || process.env.DB_USER || 'root',
  password: process.env.BRAIN_DB_PASS || process.env.DB_PASS || '',
  database: process.env.BRAIN_DB_NAME || 'software_ai_brain',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
});

module.exports = brainPool;
