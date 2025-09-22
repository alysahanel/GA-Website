const jwt = require('jsonwebtoken');
require('dotenv').config();

// Middleware untuk memeriksa apakah user sudah login
const isAuthenticated = (req, res, next) => {
  // Cek session
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }
  
  // Cek token JWT
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    res.status(401).json({ success: false, message: 'Token tidak valid atau kadaluarsa' });
  }
};

// Middleware untuk memeriksa apakah user adalah admin
const isAdmin = (req, res, next) => {
  const user = req.session.user || req.user;
  
  if (!user) {
    return res.status(401).json({ success: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  
  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Akses ditolak. Anda tidak memiliki izin.' });
  }
  
  next();
};

// Middleware untuk memeriksa role CS
const isCS = (req, res, next) => {
  const user = req.session.user || req.user;
  
  if (!user) {
    return res.status(401).json({ success: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  
  if (user.role_id !== 2) {
    return res.status(403).json({ success: false, message: 'Akses ditolak. Anda tidak memiliki izin.' });
  }
  
  next();
};

// Middleware untuk memeriksa role admin atau CS
const isAdminOrCS = (req, res, next) => {
  const user = req.session.user || req.user;
  
  if (!user) {
    return res.status(401).json({ success: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  
  // Admin (role_id = 1) or CS (role_id = 2) can access
  if (user.role_id !== 1 && user.role_id !== 2) {
    return res.status(403).json({ success: false, message: 'Akses ditolak. Anda tidak memiliki izin.' });
  }
  
  next();
};

module.exports = {
  isAuthenticated,
  isAdmin,
  isCS,
  isAdminOrCS
};