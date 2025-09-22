const itemModel = require('../models/itemModel');

class ItemController {
  // Mendapatkan semua item
  async getAllItems(req, res) {
    try {
      const { search, category } = req.query;
      const filters = {};
      
      if (search) filters.search = search;
      if (category) filters.category = category;
      
      const items = await itemModel.getAllItems(filters);
      
      res.json({
        success: true,
        data: items
      });
    } catch (error) {
      console.error('Error in getAllItems:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data item'
      });
    }
  }

  // Mendapatkan item berdasarkan ID
  async getItemById(req, res) {
    try {
      const { id } = req.params;
      const item = await itemModel.getItemById(id);
      
      if (!item) {
        return res.status(404).json({
          success: false,
          message: 'Item tidak ditemukan'
        });
      }
      
      res.json({
        success: true,
        data: item
      });
    } catch (error) {
      console.error('Error in getItemById:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data item'
      });
    }
  }

  // Membuat item baru
  async createItem(req, res) {
    try {
      const { item_id, item_name, detail, unit, stock, min_stock } = req.body;
      
      // Validasi input
      if (!item_id || !item_name || !unit) {
        return res.status(400).json({
          success: false,
          message: 'Item ID, nama item, dan unit harus diisi'
        });
      }
      
      const itemData = {
        item_id,
        item_name,
        detail: detail || '',
        unit,
        stock: stock || 0,
        min_stock: min_stock || 0
      };
      
      const newItemId = await itemModel.createItem(itemData);
      
      res.status(201).json({
        success: true,
        message: 'Item berhasil dibuat',
        data: { id: newItemId }
      });
    } catch (error) {
      console.error('Error in createItem:', error);
      
      // Handle duplicate entry
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({
          success: false,
          message: 'Item ID sudah ada'
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Gagal membuat item'
      });
    }
  }

  // Update item
  async updateItem(req, res) {
    try {
      const { id } = req.params;
      const { item_name, detail, unit, min_stock } = req.body;
      
      const itemData = {
        item_name,
        detail,
        unit,
        min_stock
      };
      
      const updated = await itemModel.updateItem(id, itemData);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Item tidak ditemukan'
        });
      }
      
      res.json({
        success: true,
        message: 'Item berhasil diupdate'
      });
    } catch (error) {
      console.error('Error in updateItem:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate item'
      });
    }
  }

  // Update stock item
  async updateStock(req, res) {
    try {
      const { id } = req.params;
      const { qty, type, description } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userId = user.id;
      
      // Validasi input
      if (!qty || !type || !['in', 'out'].includes(type)) {
        return res.status(400).json({
          success: false,
          message: 'Quantity dan type (in/out) harus diisi dengan benar'
        });
      }
      
      const transactionData = {
        item_id: id,
        qty: parseInt(qty),
        type,
        description: description || '',
        user_id: userId
      };
      
      if (type === 'in') {
        await itemModel.addStock(id, qty, transactionData);
      } else {
        await itemModel.reduceStock(id, qty, transactionData);
      }
      
      res.json({
        success: true,
        message: `Stock berhasil ${type === 'in' ? 'ditambah' : 'dikurangi'}`
      });
    } catch (error) {
      console.error('Error in updateStock:', error);
      
      if (error.message.includes('tidak mencukupi')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate stock'
      });
    }
  }

  // Mendapatkan laporan stock
  async getStockReport(req, res) {
    try {
      const { startDate, endDate, itemId } = req.query;
      
      const filters = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (itemId) filters.itemId = itemId;
      
      const report = await itemModel.getStockReport(filters);
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error('Error in getStockReport:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil laporan stock'
      });
    }
  }

  // Mendapatkan item dengan stock rendah
  async getLowStockItems(req, res) {
    try {
      const items = await itemModel.getLowStockItems();
      
      res.json({
        success: true,
        data: items
      });
    } catch (error) {
      console.error('Error in getLowStockItems:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data item stock rendah'
      });
    }
  }

  // Search item
  async searchItems(req, res) {
    try {
      const { q } = req.query;
      
      if (!q) {
        return res.status(400).json({
          success: false,
          message: 'Query pencarian harus diisi'
        });
      }
      
      const items = await itemModel.searchItems(q);
      
      res.json({
        success: true,
        data: items
      });
    } catch (error) {
      console.error('Error in searchItems:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mencari item'
      });
    }
  }
}

module.exports = new ItemController();