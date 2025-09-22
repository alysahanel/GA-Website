const mysql = require('mysql2/promise');
require('dotenv').config();

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ga_system'
};

async function dropAndRecreateItemsTable() {
  const connection = await mysql.createConnection(dbConfig);
  
  try {
    console.log('🔧 Disabling foreign key checks...');
    await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
    
    console.log('🗑️ Dropping existing items table...');
    await connection.execute('DROP TABLE IF EXISTS items');
    
    console.log('🔨 Creating new items table with correct schema...');
    await connection.execute(`
      CREATE TABLE items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        item_id VARCHAR(20) UNIQUE,
        item_name VARCHAR(255) NOT NULL,
        detail TEXT,
        unit VARCHAR(50) DEFAULT 'pcs',
        stock INT DEFAULT 0,
        min_stock INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    console.log('🔧 Re-enabling foreign key checks...');
    await connection.execute('SET FOREIGN_KEY_CHECKS = 1');
    
    console.log('✅ Items table recreated successfully');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

dropAndRecreateItemsTable();