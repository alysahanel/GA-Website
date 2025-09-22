const mysql = require('mysql2/promise');
require('dotenv').config();

async function testTableRelations() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ga_system'
    });

    console.log('✅ Database connected successfully');

    // Test struktur tabel users
    const [userColumns] = await connection.execute(`DESCRIBE users`);
    console.log('\n📋 Users Table Structure:');
    console.table(userColumns);

    // Test relasi users dengan roles (menggunakan kolom role enum)
    const [userRoles] = await connection.execute(`
      SELECT username, role 
      FROM users 
      LIMIT 5
    `);
    console.log('\n📊 User Roles:');
    console.table(userRoles);

    // Test relasi users dengan departments (menggunakan kolom department)
    const [userDepts] = await connection.execute(`
      SELECT username, department 
      FROM users 
      LIMIT 5
    `);
    console.log('\n🏢 User Departments:');
    console.table(userDepts);

    // Test data users
    const [users] = await connection.execute(`SELECT * FROM users LIMIT 3`);
    console.log('\n👥 Sample Users Data:');
    console.table(users);

    await connection.end();
    console.log('\n✅ All table relations working properly');
  } catch (error) {
    console.error('❌ Error testing table relations:', error.message);
    console.error('Full error:', error);
  }
}

testTableRelations();