const { pool } = require('../config/database');
const bcrypt = require('bcrypt');

class UserModel {
  // Mendapatkan semua user
  async getAllUsers() {
    try {
      const [rows] = await pool.query(`
        SELECT u.id, u.username, u.pic_name, d.dept_name, r.role_name, 
        u.created_at, creator.username as created_by
        FROM users u
        LEFT JOIN departments d ON u.dept_id = d.id
        LEFT JOIN roles r ON u.role_id = r.id
        LEFT JOIN users creator ON u.created_by = creator.id
        ORDER BY u.created_at DESC
      `);
      return rows;
    } catch (error) {
      console.error('Error getting all users:', error);
      throw error;
    }
  }

  // Mendapatkan user berdasarkan ID
  async getUserById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
      return rows[0];
    } catch (error) {
      console.error('Error getting user by ID:', error);
      throw error;
    }
  }

  // Mendapatkan user berdasarkan username
  async getUserByUsername(username) {
    try {
      const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
      return rows[0];
    } catch (error) {
      console.error('Error getting user by username:', error);
      throw error;
    }
  }

  // Membuat user baru
  async createUser(userData) {
    try {
      const { username, password, pic_name, dept_id, role_id, created_by } = userData;
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const [result] = await pool.query(
        'INSERT INTO users (username, password, pic_name, dept_id, role_id, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [username, hashedPassword, pic_name, dept_id, role_id, created_by]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  // Update password user
  async updatePassword(userId, newPassword) {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      const [result] = await pool.query(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, userId]
      );
      
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    }
  }

  // Verifikasi password
  async verifyPassword(plainPassword, hashedPassword) {
    try {
      return await bcrypt.compare(plainPassword, hashedPassword);
    } catch (error) {
      console.error('Error verifying password:', error);
      throw error;
    }
  }

  // Mendapatkan semua role
  async getAllRoles() {
    try {
      const [rows] = await pool.query('SELECT * FROM roles');
      return rows;
    } catch (error) {
      console.error('Error getting all roles:', error);
      throw error;
    }
  }

  // Mendapatkan semua departemen
  async getAllDepartments() {
    try {
      const [rows] = await pool.query('SELECT * FROM departments');
      return rows;
    } catch (error) {
      console.error('Error getting all departments:', error);
      throw error;
    }
  }
}

module.exports = new UserModel();