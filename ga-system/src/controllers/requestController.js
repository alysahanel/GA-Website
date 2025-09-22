const { pool } = require('../config/database');

class RequestController {
  // Get all requests with filters
  static async getAllRequests(req, res) {
    try {
      const { start_date, end_date, item, department, role } = req.query;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userId = user.id;
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      let query = `
        SELECT r.*, u.username as pic, u.department, u.full_name as sender, 
               i.item_name, i.detail, i.unit, i.item_id,
               r.receiver as receiver_name
        FROM requests r
        JOIN users u ON r.user_id = u.id
        JOIN items i ON r.item_id = i.id
        WHERE 1=1
      `;
      
      const params = [];

      // Role-based filtering
      if (userRole === 'user') {
        query += ' AND r.user_id = ?';
        params.push(userId);
      }

      // Date filtering
      if (start_date) {
        query += ' AND r.req_date >= ?';
        params.push(start_date);
      }
      if (end_date) {
        query += ' AND r.req_date <= ?';
        params.push(end_date);
      }

      // Item filtering
      if (item) {
        query += ' AND i.item_name LIKE ?';
        params.push(`%${item}%`);
      }

      // Department filtering
      if (department) {
        query += ' AND u.department LIKE ?';
        params.push(`%${department}%`);
      }

      query += ' ORDER BY r.created_at DESC';

      const [requests] = await pool.execute(query, params);
      res.json({ success: true, data: requests });
    } catch (error) {
      console.error('Error fetching requests:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Create new request (user only)
  static async createRequest(req, res) {
    try {
      const { req_date, item_name, detail, qty, unit } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userId = user.id;
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      if (userRole !== 'user') {
        return res.status(403).json({ success: false, message: 'Only users can create requests' });
      }

      // Validate required fields
      if (!req_date || !item_name || !detail || !qty || !unit) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
      }

      // Generate request ID
      const reqId = 'REQ' + Date.now();
      let itemId;

      // Check if item exists, if not create it
      let [items] = await pool.execute('SELECT id FROM items WHERE item_name = ?', [item_name]);
      
      if (items.length === 0) {
        const [result] = await pool.execute(
          'INSERT INTO items (item_id, item_name, detail, unit, stock) VALUES (?, ?, ?, ?, 0)',
          ['ITM' + Date.now(), item_name, detail, unit]
        );
        itemId = result.insertId;
      } else {
        itemId = items[0].id;
      }

      // Use provided req_date or current date
      const requestDate = req_date || new Date().toISOString().split('T')[0];

      // Create request
       await pool.execute(
         'INSERT INTO requests (req_id, user_id, item_id, qty, req_date) VALUES (?, ?, ?, ?, ?)',
         [reqId, userId, itemId, qty, requestDate]
       );

      res.json({ success: true, message: 'Request created successfully', req_id: reqId });
    } catch (error) {
      console.error('Error creating request:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Update request status (admin only)
  static async updateRequestStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, comment } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      if (userRole !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can update request status' });
      }

      await pool.execute(
         'UPDATE requests SET status = ?, comment = ? WHERE id = ?',
         [status, comment, id]
       );

      res.json({ success: true, message: 'Request status updated successfully' });
    } catch (error) {
      console.error('Error updating request status:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Update comment only (admin only)
  static async updateComment(req, res) {
    try {
      const { id } = req.params;
      const { comment } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      if (userRole !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can update comments' });
      }

      await pool.execute(
         'UPDATE requests SET comment = ? WHERE id = ?',
         [comment, id]
       );

      res.json({ success: true, message: 'Comment updated successfully' });
    } catch (error) {
      console.error('Error updating comment:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Update delivery info (CS only)
  static async updateDelivery(req, res) {
    try {
      const { id } = req.params;
      const { delivery_date, sender, receiver_name, delivery_notes } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Allow both admin and CS to update delivery info
      if (userRole !== 'cs' && userRole !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin and CS can update delivery info' });
      }

      await pool.execute(
         'UPDATE requests SET delivery_date = ?, sender = ?, receiver_name = ?, delivery_notes = ?, status = "delivered" WHERE id = ? AND status = "approved"',
         [delivery_date, sender, receiver_name, delivery_notes, id]
       );

      res.json({ success: true, message: 'Delivery info updated successfully' });
    } catch (error) {
      console.error('Error updating delivery info:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get dashboard stats
  static async getDashboardStats(req, res) {
    try {
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      const userId = user.id;
      
      let stats = {};

      if (userRole === 'admin') {
        // Total pending requests
        const [pendingCount] = await pool.execute(
          'SELECT COUNT(*) as count FROM requests WHERE status = "pending"'
        );
        stats.pendingCount = pendingCount[0].count;

        // Total items
        const [totalItems] = await pool.execute(
          'SELECT COUNT(*) as count FROM items'
        );
        stats.totalItems = totalItems[0].count;

        // Total users
        const [totalUsers] = await pool.execute(
          'SELECT COUNT(*) as count FROM users'
        );
        stats.totalUsers = totalUsers[0].count;

        // Total departments
        const [totalDepartments] = await pool.execute(
          'SELECT COUNT(*) as count FROM departments'
        );
        stats.totalDepartments = totalDepartments[0].count;

        // Recent requests with department info
        const [recentRequests] = await pool.execute(`
          SELECT r.*, u.username as pic, i.item_name, d.dept_name
          FROM requests r 
          JOIN users u ON r.user_id = u.id 
          JOIN items i ON r.item_id = i.id 
          LEFT JOIN departments d ON u.dept_id = d.dept_id
          ORDER BY r.created_at DESC 
          LIMIT 5
        `);
        stats.recentRequests = recentRequests;

      } else if (userRole === 'cs') {
        // Total pending delivery
        const [pendingDeliveryCount] = await pool.execute(
          'SELECT COUNT(*) as count FROM requests WHERE status = "approved" AND delivery_date IS NULL'
        );
        stats.pendingDeliveryCount = pendingDeliveryCount[0].count;

        // Recent requests
        const [recentRequests] = await pool.execute(`
          SELECT r.*, u.username as pic, i.item_name 
          FROM requests r 
          JOIN users u ON r.user_id = u.id 
          JOIN items i ON r.item_id = i.id 
          WHERE r.status IN ('approved', 'delivered')
          ORDER BY r.created_at DESC 
          LIMIT 5
        `);
        stats.recentRequests = recentRequests;

      } else if (userRole === 'user') {
        // Total pending requests for this user
        const [pendingCount] = await pool.execute(
          'SELECT COUNT(*) as count FROM requests WHERE user_id = ? AND status = "pending"',
          [userId]
        );
        stats.pendingCount = pendingCount[0].count;

        // Recent requests for this user
        const [recentRequests] = await pool.execute(`
          SELECT r.*, u.username as pic, i.item_name 
          FROM requests r 
          JOIN users u ON r.user_id = u.id 
          JOIN items i ON r.item_id = i.id 
          WHERE r.user_id = ?
          ORDER BY r.created_at DESC 
          LIMIT 5
        `, [userId]);
        stats.recentRequests = recentRequests;
      }

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
}

module.exports = RequestController;