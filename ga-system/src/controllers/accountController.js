const { pool } = require('../config/database');
const bcrypt = require('bcrypt');

class AccountController {
  // Get all accounts (admin only)
  static async getAllAccounts(req, res) {
    try {
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      // Only admin can manage accounts
      if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can manage accounts' });
      }

      const [users] = await pool.execute(`
        SELECT id, username, email, full_name, role, department, is_active, created_at, updated_at
        FROM users 
        ORDER BY created_at DESC
      `);

      res.json({ success: true, data: users });
    } catch (error) {
      console.error('Error fetching accounts:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Create new account (admin only)
  static async createAccount(req, res) {
    try {
      const { username, password, email, full_name, role, department } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const createdBy = user.id;

      // Only admin can create accounts
      if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can create accounts' });
      }

      // Validate required fields
      if (!username || !password || !email || !full_name || !role || !department) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
      }

      // Validate role
      if (!['admin', 'cs', 'user'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role' });
      }

      // Check if username already exists
      const [existingUsers] = await pool.execute('SELECT id FROM users WHERE username = ?', [username]);
      if (existingUsers.length > 0) {
        return res.status(400).json({ success: false, message: 'Username already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      await pool.execute(
        'INSERT INTO users (username, password, email, full_name, role, department, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)',
        [username, hashedPassword, email, full_name, role, department]
      );

      res.json({ success: true, message: 'Account created successfully' });
    } catch (error) {
      console.error('Error creating account:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Update account (admin only)
  static async updateAccount(req, res) {
    try {
      const { id } = req.params;
      const { username, email, full_name, role, department, is_active } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      // Only admin can update accounts
      if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can update accounts' });
      }

      // Check if account exists
      const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
      if (users.length === 0) {
        return res.status(404).json({ success: false, message: 'Account not found' });
      }

      // Update account
      await pool.execute(
        'UPDATE users SET username = ?, email = ?, full_name = ?, role = ?, department = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [username, email, full_name, role, department, is_active, id]
      );

      res.json({ success: true, message: 'Account updated successfully' });
    } catch (error) {
      console.error('Error updating account:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Update password (admin only)
  static async updatePassword(req, res) {
    try {
      const { id } = req.params;
      const { password } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      // Only admin can update passwords
      if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can update passwords' });
      }

      // Validate password
      if (!password || password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
      }

      // Check if account exists
      const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
      if (users.length === 0) {
        return res.status(404).json({ success: false, message: 'Account not found' });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Update password
      await pool.execute(
        'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [hashedPassword, id]
      );

      res.json({ success: true, message: 'Password updated successfully' });
    } catch (error) {
      console.error('Error updating password:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Delete account (admin only)
  static async deleteAccount(req, res) {
    try {
      const { id } = req.params;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const currentUserId = user.id;

      // Only admin can delete accounts
      if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can delete accounts' });
      }

      // Prevent admin from deleting their own account
      if (parseInt(id) === currentUserId) {
        return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
      }

      // Check if account exists
      const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
      if (users.length === 0) {
        return res.status(404).json({ success: false, message: 'Account not found' });
      }

      // Delete account
      await pool.execute('DELETE FROM users WHERE id = ?', [id]);

      res.json({ success: true, message: 'Account deleted successfully' });
    } catch (error) {
      console.error('Error deleting account:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get departments list
  static async getDepartments(req, res) {
    try {
      const departments = [
        'HRGA Legal',
        'HSE',
        'FAT (Finance Accounting Tax)',
        'Production',
        'QA/QC',
        'Purchasing',
        'PPIC Warehouse EXIM (Export Import)',
        'IT & Sales',
        'Maintenance',
        'WH (Warehouse)' // For CS
      ];

      res.json({ success: true, data: departments });
    } catch (error) {
      console.error('Error fetching departments:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
}

module.exports = AccountController;