const db = require('../config/database');

class StockController {
  // Get all items with search
  static async getAllItems(req, res) {
    try {
      const { search } = req.query;
      
      let query = 'SELECT * FROM items WHERE 1=1';
      const params = [];

      if (search) {
        query += ' AND (item_name LIKE ? OR detail LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      query += ' ORDER BY item_name ASC';

      const [items] = await db.execute(query, params);
      res.json({ success: true, data: items });
    } catch (error) {
      console.error('Error fetching items:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Add stock (admin and CS only)
  static async addStock(req, res) {
    try {
      const { item_id, item_name, detail, qty, unit, date } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      const createdBy = user.id;

      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can add stock' });
      }

      let itemId = item_id;

      // If item doesn't exist, create new item
      if (!item_id && item_name) {
        const newItemId = 'ITM' + Date.now();
        const [result] = await db.execute(
          'INSERT INTO items (item_id, item_name, detail, unit, stock) VALUES (?, ?, ?, ?, ?)',
          [newItemId, item_name, detail, unit, qty]
        );
        itemId = result.insertId;
      } else {
        // Update existing item stock
        await db.execute(
          'UPDATE items SET stock = stock + ? WHERE id = ?',
          [qty, item_id]
        );
      }

      // Record transaction
      const transactionId = 'TXN' + Date.now();
      await db.execute(
        'INSERT INTO stock_transactions (transaction_id, item_id, qty, process, process_date, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [transactionId, itemId, qty, 'stock_in', date || new Date().toISOString().split('T')[0], createdBy]
      );

      res.json({ success: true, message: 'Stock added successfully' });
    } catch (error) {
      console.error('Error adding stock:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get stock process report
  static async getStockReport(req, res) {
    try {
      const { startDate, endDate } = req.query;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can view stock report' });
      }

      let query = `
        SELECT st.*, i.item_name, i.detail, i.unit, u.username as pic
        FROM stock_transactions st
        JOIN items i ON st.item_id = i.id
        LEFT JOIN users u ON st.created_by = u.id
        WHERE 1=1
      `;
      
      const params = [];

      if (startDate) {
        query += ' AND st.process_date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        query += ' AND st.process_date <= ?';
        params.push(endDate);
      }

      query += ' ORDER BY st.process_date DESC';

      const [transactions] = await db.execute(query, params);
      res.json({ success: true, data: transactions });
    } catch (error) {
      console.error('Error fetching stock report:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Process stock out when item is delivered
  static async processStockOut(itemId, qty, requestId, deliveredBy) {
    try {
      // Update item stock
      await db.execute(
        'UPDATE items SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [qty, itemId, qty]
      );

      // Record transaction
      const transactionId = 'TXN' + Date.now();
      await db.execute(
        'INSERT INTO stock_transactions (transaction_id, item_id, qty, process, process_date, created_by, req_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [transactionId, itemId, qty, 'stock_out', new Date().toISOString().split('T')[0], deliveredBy, requestId]
      );

      return true;
    } catch (error) {
      console.error('Error processing stock out:', error);
      return false;
    }
  }

  // Search items for dashboard
  static async searchItems(req, res) {
    try {
      const { search } = req.query;
      
      let query = 'SELECT * FROM items WHERE item_name LIKE ? OR detail LIKE ? LIMIT 10';
      const params = [`%${search}%`, `%${search}%`];

      const [items] = await db.execute(query, params);
      res.json({ success: true, data: items });
    } catch (error) {
      console.error('Error searching items:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
}

module.exports = StockController;