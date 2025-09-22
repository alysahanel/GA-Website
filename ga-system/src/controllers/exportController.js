const XLSX = require('xlsx');
const db = require('../config/database');

class ExportController {
  // Export stock data to Excel
  static async exportStock(req, res) {
    try {
      const user = req.session.user || req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      // Get all items with stock information
      const [items] = await db.execute(`
        SELECT 
          item_id,
          item_name,
          detail,
          stock,
          unit,
          min_stock,
          CASE 
            WHEN stock <= min_stock THEN 'Low Stock'
            ELSE 'Normal'
          END as stock_status,
          created_at,
          updated_at
        FROM items 
        ORDER BY item_name
      `);

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(items.map(item => ({
        'Item ID': item.item_id,
        'Item Name': item.item_name,
        'Detail': item.detail || '',
        'Current Stock': item.stock,
        'Unit': item.unit,
        'Min Stock': item.min_stock,
        'Stock Status': item.stock_status,
        'Created Date': new Date(item.created_at).toLocaleDateString('id-ID'),
        'Last Updated': new Date(item.updated_at).toLocaleDateString('id-ID')
      })));

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Stock Data');

      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      // Set response headers
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=stock_data_${new Date().toISOString().split('T')[0]}.xlsx`);

      res.send(buffer);
    } catch (error) {
      console.error('Export stock error:', error);
      res.status(500).json({ success: false, message: 'Failed to export stock data' });
    }
  }

  // Export stock report to Excel
  static async exportStockReport(req, res) {
    try {
      const user = req.session.user || req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      const { startDate, endDate } = req.query;

      let query = `
        SELECT 
          st.transaction_id,
          st.item_id,
          i.item_name,
          i.detail,
          st.qty,
          i.unit,
          st.type,
          st.process,
          st.process_date,
          st.department,
          st.pic,
          st.req_department,
          st.receiver,
          u.full_name as created_by_name
        FROM stock_transactions st
        JOIN items i ON st.item_id = i.id
        LEFT JOIN users u ON st.created_by = u.id
      `;

      const params = [];
      if (startDate && endDate) {
        query += ' WHERE st.process_date BETWEEN ? AND ?';
        params.push(startDate, endDate);
      }

      query += ' ORDER BY st.process_date DESC, st.created_at DESC';

      const [transactions] = await db.execute(query, params);

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(transactions.map(trans => ({
        'Transaction ID': trans.transaction_id,
        'Item ID': trans.item_id,
        'Item Name': trans.item_name,
        'Detail': trans.detail || '',
        'Quantity': trans.qty,
        'Unit': trans.unit,
        'Type': trans.type === 'in' ? 'Stock In' : 'Stock Out',
        'Process': trans.process || '',
        'Process Date': new Date(trans.process_date).toLocaleDateString('id-ID'),
        'Department': trans.department || '',
        'PIC': trans.pic || '',
        'Request Department': trans.req_department || '',
        'Receiver': trans.receiver || '',
        'Created By': trans.created_by_name || ''
      })));

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Stock Report');

      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      // Set response headers
      const dateRange = startDate && endDate ? `_${startDate}_to_${endDate}` : '';
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=stock_report${dateRange}_${new Date().toISOString().split('T')[0]}.xlsx`);

      res.send(buffer);
    } catch (error) {
      console.error('Export stock report error:', error);
      res.status(500).json({ success: false, message: 'Failed to export stock report' });
    }
  }

  // Export requests to Excel
  static async exportRequests(req, res) {
    try {
      const user = req.session.user || req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      const { startDate, endDate, item, department } = req.query;

      let query = `
        SELECT 
          r.id,
          u.full_name as requester_name,
          u.department as requester_department,
          i.item_id,
          i.item_name,
          i.detail,
          r.qty,
          i.unit,
          r.status,
          r.comment,
          r.delivery_date,
          r.sender,
          r.receiver as receiver_name,
          r.req_date,
          r.created_at
        FROM requests r
        JOIN users u ON r.user_id = u.id
        JOIN items i ON r.item_id = i.id
      `;

      const params = [];
      let whereConditions = [];

      // Role-based access control
      if (userRole === 'user') {
        whereConditions.push('r.user_id = ?');
        params.push(user.id);
      }

      // Date filtering
      if (startDate && endDate) {
        whereConditions.push('r.req_date BETWEEN ? AND ?');
        params.push(startDate, endDate);
      }

      // Item filtering
      if (item) {
        whereConditions.push('i.item_name LIKE ?');
        params.push(`%${item}%`);
      }

      // Department filtering
      if (department) {
        whereConditions.push('u.department LIKE ?');
        params.push(`%${department}%`);
      }

      if (whereConditions.length > 0) {
        query += ' WHERE ' + whereConditions.join(' AND ');
      }

      query += ' ORDER BY r.req_date DESC, r.created_at DESC';

      const [requests] = await db.execute(query, params);

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(requests.map(req => ({
        'Request ID': req.id,
        'Requester': req.requester_name,
        'Department': req.requester_department,
        'Item ID': req.item_id,
        'Item Name': req.item_name,
        'Detail': req.detail || '',
        'Quantity': req.qty,
        'Unit': req.unit,
        'Status': req.status.charAt(0).toUpperCase() + req.status.slice(1),
        'Comment': req.comment || '',
        'Delivery Date': req.delivery_date ? new Date(req.delivery_date).toLocaleDateString('id-ID') : '',
        'Sender': req.sender || '',
        'Receiver': req.receiver_name || '',
        'Request Date': new Date(req.req_date).toLocaleDateString('id-ID'),
        'Created At': new Date(req.created_at).toLocaleDateString('id-ID')
      })));

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Requests Data');

      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      // Set response headers
      const dateRange = startDate && endDate ? `_${startDate}_to_${endDate}` : '';
      const userPrefix = userRole === 'user' ? '_personal' : '';
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=requests${userPrefix}${dateRange}_${new Date().toISOString().split('T')[0]}.xlsx`);

      res.send(buffer);
    } catch (error) {
      console.error('Export requests error:', error);
      res.status(500).json({ success: false, message: 'Failed to export requests data' });
    }
  }

  // Export accounts to Excel (Admin only)
  static async exportAccounts(req, res) {
    try {
      const user = req.session.user || req.user;
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }

      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      
      if (userRole !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }

      // Get all users
      const [users] = await db.execute(`
        SELECT 
          u.id,
          u.username,
          u.email,
          u.full_name,
          u.role,
          u.department,
          u.is_active,
          creator.full_name as created_by_name,
          u.created_at,
          u.updated_at
        FROM users u
        LEFT JOIN users creator ON u.created_by = creator.id
        ORDER BY u.created_at DESC
      `);

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(users.map(user => ({
        'User ID': user.id,
        'Username': user.username,
        'Email': user.email || '',
        'Full Name': user.full_name,
        'Role': user.role.charAt(0).toUpperCase() + user.role.slice(1),
        'Department': user.department || '',
        'Status': user.is_active ? 'Active' : 'Inactive',
        'Created By': user.created_by_name || 'System',
        'Created Date': new Date(user.created_at).toLocaleDateString('id-ID'),
        'Last Updated': new Date(user.updated_at).toLocaleDateString('id-ID')
      })));

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'User Accounts');

      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      // Set response headers
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=user_accounts_${new Date().toISOString().split('T')[0]}.xlsx`);

      res.send(buffer);
    } catch (error) {
      console.error('Export accounts error:', error);
      res.status(500).json({ success: false, message: 'Failed to export accounts data' });
    }
  }
}

module.exports = ExportController;