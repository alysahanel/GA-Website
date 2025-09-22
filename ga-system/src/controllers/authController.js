const userModel = require('../models/userModel');
const jwt = require('jsonwebtoken');
require('dotenv').config();

class AuthController {
  // Login user
  async login(req, res) {
    try {
      const { username, password } = req.body;
      
      // Validasi input
      if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username dan password diperlukan' });
      }
      
      // Cek user di database
      const user = await userModel.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Username atau password salah' });
      }
      
      // Verifikasi password
      const isPasswordValid = await userModel.verifyPassword(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ success: false, message: 'Username atau password salah' });
      }
      
      // Buat token JWT
      const token = jwt.sign(
        { 
          id: user.id, 
          username: user.username, 
          role: user.role 
        },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      // Simpan user info di session
      req.session.user = {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
        department: user.department
      };
      
      // Kirim response
      res.status(200).json({
        success: true,
        message: 'Login berhasil',
        token,
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          role: user.role,
          department: user.department
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
  
  // Logout user
  async logout(req, res) {
    try {
      // Hapus session
      req.session.destroy((err) => {
        if (err) {
          return res.status(500).json({ success: false, message: 'Gagal logout' });
        }
        res.clearCookie('connect.sid');
        res.status(200).json({ success: true, message: 'Logout berhasil' });
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
  
  // Cek status autentikasi
  async checkAuth(req, res) {
    try {
      if (req.session.user) {
        res.status(200).json({
          success: true,
          user: req.session.user
        });
      } else {
        res.status(401).json({
          success: false,
          message: 'Tidak terautentikasi'
        });
      }
    } catch (error) {
      console.error('Check auth error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
}

module.exports = new AuthController();