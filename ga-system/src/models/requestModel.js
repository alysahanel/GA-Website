const { pool } = require('../config/database');

class RequestModel {
  // Mendapatkan semua request
  async getAllRequests(filters = {}) {
    try {
      let query = `
        SELECT 
          r.id,
          r.req_id,
          r.req_date,
          i.item_id,
          i.item_name,
          i.detail,
          r.qty,
          i.unit,
          d.dept_name as dept,
          u.pic_name as pic,
          r.status,
          r.comment,
          r.delivery_date,
          cs.pic_name as sender,
          r.receiver
        FROM requests r
        JOIN items i ON r.item_id = i.id
        JOIN users u ON r.user_id = u.id
        JOIN departments d ON u.dept_id = d.id
        LEFT JOIN users cs ON r.sender_id = cs.id
        WHERE 1=1
      `;
      
      const params = [];
      
      // Filter berdasarkan tanggal
      if (filters.startDate && filters.endDate) {
        query += ' AND DATE(r.req_date) BETWEEN ? AND ?';
        params.push(filters.startDate, filters.endDate);
      }
      
      // Filter berdasarkan item
      if (filters.itemSearch) {
        query += ' AND (i.item_name LIKE ? OR i.item_id LIKE ?)';
        params.push(`%${filters.itemSearch}%`, `%${filters.itemSearch}%`);
      }
      
      // Filter berdasarkan department
      if (filters.deptSearch) {
        query += ' AND d.dept_name LIKE ?';
        params.push(`%${filters.deptSearch}%`);
      }
      
      // Filter berdasarkan user (untuk user biasa)
      if (filters.userId) {
        query += ' AND r.user_id = ?';
        params.push(filters.userId);
      }
      
      query += ' ORDER BY r.req_date DESC';
      
      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Error getting all requests:', error);
      throw error;
    }
  }

  // Mendapatkan request berdasarkan ID
  async getRequestById(id) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          r.*,
          i.item_name,
          i.item_id,
          i.detail as item_detail,
          i.unit,
          u.pic_name,
          d.dept_name
        FROM requests r
        JOIN items i ON r.item_id = i.id
        JOIN users u ON r.user_id = u.id
        JOIN departments d ON u.dept_id = d.id
        WHERE r.id = ?
      `, [id]);
      
      return rows[0];
    } catch (error) {
      console.error('Error getting request by ID:', error);
      throw error;
    }
  }

  // Membuat request baru
  async createRequest(requestData) {
    try {
      const { req_id, item_id, qty, user_id } = requestData;
      
      const [result] = await pool.query(
        'INSERT INTO requests (req_id, item_id, qty, user_id) VALUES (?, ?, ?, ?)',
        [req_id, item_id, qty, user_id]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('Error creating request:', error);
      throw error;
    }
  }

  // Update status request (approve/reject)
  async updateRequestStatus(requestId, status, comment = null) {
    try {
      const [result] = await pool.query(
        'UPDATE requests SET status = ?, comment = ? WHERE id = ?',
        [status, comment, requestId]
      );
      
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating request status:', error);
      throw error;
    }
  }

  // Update delivery info (untuk CS)
  async updateDeliveryInfo(requestId, deliveryDate, senderId, receiver) {
    try {
      const [result] = await pool.query(
        'UPDATE requests SET delivery_date = ?, sender_id = ?, receiver = ? WHERE id = ?',
        [deliveryDate, senderId, receiver, requestId]
      );
      
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating delivery info:', error);
      throw error;
    }
  }

  // Mendapatkan request terbaru
  async getRecentRequests(limit = 5, userId = null) {
    try {
      let query = `
        SELECT 
          r.req_id,
          r.req_date,
          i.item_name,
          r.qty,
          i.unit,
          r.status,
          u.pic_name
        FROM requests r
        JOIN items i ON r.item_id = i.id
        JOIN users u ON r.user_id = u.id
      `;
      
      const params = [];
      
      if (userId) {
        query += ' WHERE r.user_id = ?';
        params.push(userId);
      }
      
      query += ' ORDER BY r.req_date DESC LIMIT ?';
      params.push(limit);
      
      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Error getting recent requests:', error);
      throw error;
    }
  }

  // Mendapatkan jumlah pending request
  async getPendingRequestCount(userId = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM requests WHERE status = ?';
      const params = ['pending'];
      
      if (userId) {
        query += ' AND user_id = ?';
        params.push(userId);
      }
      
      const [rows] = await pool.query(query, params);
      return rows[0].count;
    } catch (error) {
      console.error('Error getting pending request count:', error);
      throw error;
    }
  }

  // Mendapatkan jumlah pending delivery (untuk CS)
  async getPendingDeliveryCount() {
    try {
      const [rows] = await pool.query(
        'SELECT COUNT(*) as count FROM requests WHERE status = ? AND delivery_date IS NULL',
        ['approved']
      );
      return rows[0].count;
    } catch (error) {
      console.error('Error getting pending delivery count:', error);
      throw error;
    }
  }

  // Generate request ID otomatis
  async generateRequestId() {
    try {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      
      const datePrefix = `REQ${year}${month}${day}`;
      
      // Cari nomor urut terakhir untuk hari ini
      const [rows] = await pool.query(
        'SELECT req_id FROM requests WHERE req_id LIKE ? ORDER BY req_id DESC LIMIT 1',
        [`${datePrefix}%`]
      );
      
      let sequence = 1;
      if (rows.length > 0) {
        const lastId = rows[0].req_id;
        const lastSequence = parseInt(lastId.substring(datePrefix.length));
        sequence = lastSequence + 1;
      }
      
      return `${datePrefix}${String(sequence).padStart(3, '0')}`;
    } catch (error) {
      console.error('Error generating request ID:', error);
      throw error;
    }
  }
}

module.exports = new RequestModel();