const { pool } = require('../config/database');

class ItemModel {
  // Mendapatkan semua item
  async getAllItems(filters = {}) {
    try {
      let query = 'SELECT * FROM items WHERE 1=1';
      const params = [];
      
      if (filters.search) {
        query += ' AND (item_name LIKE ? OR detail LIKE ? OR item_id LIKE ?)';
        params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
      }
      
      if (filters.category) {
        query += ' AND category = ?';
        params.push(filters.category);
      }
      
      query += ' ORDER BY item_name';
      
      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Error getting all items:', error);
      throw error;
    }
  }

  // Mendapatkan item berdasarkan ID
  async getItemById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM items WHERE id = ?', [id]);
      return rows[0];
    } catch (error) {
      console.error('Error getting item by ID:', error);
      throw error;
    }
  }

  // Mencari item berdasarkan nama
  async searchItems(searchTerm) {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM items WHERE item_name LIKE ? OR item_id LIKE ? ORDER BY item_name',
        [`%${searchTerm}%`, `%${searchTerm}%`]
      );
      return rows;
    } catch (error) {
      console.error('Error searching items:', error);
      throw error;
    }
  }

  // Membuat item baru
  async createItem(itemData) {
    try {
      const { item_id, item_name, detail, stock, unit } = itemData;
      
      const [result] = await pool.query(
        'INSERT INTO items (item_id, item_name, detail, stock, unit) VALUES (?, ?, ?, ?, ?)',
        [item_id, item_name, detail, stock || 0, unit]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('Error creating item:', error);
      throw error;
    }
  }

  // Update stok item (hanya untuk penambahan stok)
  async updateStock(itemId, quantity, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Update stok item
      await connection.query(
        'UPDATE items SET stock = stock + ? WHERE id = ?',
        [quantity, itemId]
      );
      
      // Catat transaksi stok
      await connection.query(
        'INSERT INTO stock_transactions (item_id, qty, process, user_id) VALUES (?, ?, ?, ?)',
        [itemId, quantity, 'in', userId]
      );
      
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      console.error('Error updating stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // Mengurangi stok item (untuk delivery)
  async reduceStock(itemId, quantity, requestId, userId) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Cek stok tersedia
      const [itemRows] = await connection.query('SELECT stock FROM items WHERE id = ?', [itemId]);
      if (!itemRows[0] || itemRows[0].stock < quantity) {
        throw new Error('Stok tidak mencukupi');
      }
      
      // Update stok item
      await connection.query(
        'UPDATE items SET stock = stock - ? WHERE id = ?',
        [quantity, itemId]
      );
      
      // Catat transaksi stok
      await connection.query(
        'INSERT INTO stock_transactions (item_id, qty, process, request_id, user_id) VALUES (?, ?, ?, ?, ?)',
        [itemId, quantity, 'out', requestId, userId]
      );
      
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      console.error('Error reducing stock:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // Mendapatkan laporan transaksi stok
  async getStockReport(startDate, endDate) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          st.id as transaction_id,
          i.item_id,
          i.item_name,
          i.detail,
          st.qty,
          i.unit,
          st.process,
          st.transaction_date as process_date,
          d.dept_name as depart,
          u.pic_name as pic,
          CASE 
            WHEN r.id IS NOT NULL THEN rd.dept_name 
            ELSE NULL 
          END as req_dep,
          r.receiver
        FROM stock_transactions st
        JOIN items i ON st.item_id = i.id
        JOIN users u ON st.user_id = u.id
        JOIN departments d ON u.dept_id = d.id
        LEFT JOIN requests r ON st.request_id = r.id
        LEFT JOIN users ru ON r.user_id = ru.id
        LEFT JOIN departments rd ON ru.dept_id = rd.id
        WHERE DATE(st.transaction_date) BETWEEN ? AND ?
        ORDER BY st.transaction_date DESC
      `, [startDate, endDate]);
      
      return rows;
    } catch (error) {
      console.error('Error getting stock report:', error);
      throw error;
    }
  }
}

module.exports = new ItemModel();