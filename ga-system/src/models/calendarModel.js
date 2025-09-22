const { pool } = require('../config/database');

class CalendarModel {
  // Mendapatkan semua event
  async getAllEvents() {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ce.*,
          u.pic_name as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        ORDER BY ce.event_date, ce.event_time
      `);
      return rows;
    } catch (error) {
      console.error('Error getting all events:', error);
      throw error;
    }
  }

  // Mendapatkan event berdasarkan ID
  async getEventById(id) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ce.*,
          u.pic_name as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.id = ?
      `, [id]);
      
      return rows[0];
    } catch (error) {
      console.error('Error getting event by ID:', error);
      throw error;
    }
  }

  // Mendapatkan event berdasarkan tanggal
  async getEventsByDate(date) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ce.*,
          u.pic_name as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date = ?
        ORDER BY ce.event_time
      `, [date]);
      
      return rows;
    } catch (error) {
      console.error('Error getting events by date:', error);
      throw error;
    }
  }

  // Mendapatkan event dalam rentang tanggal
  async getEventsByDateRange(startDate, endDate) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          ce.*,
          u.pic_name as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date BETWEEN ? AND ?
        ORDER BY ce.event_date, ce.event_time
      `, [startDate, endDate]);
      
      return rows;
    } catch (error) {
      console.error('Error getting events by date range:', error);
      throw error;
    }
  }

  // Membuat event baru
  async createEvent(eventData) {
    try {
      const { event_date, event_time, title, description, created_by } = eventData;
      
      const [result] = await pool.query(
        'INSERT INTO calendar_events (event_date, event_time, title, description, created_by) VALUES (?, ?, ?, ?, ?)',
        [event_date, event_time, title, description, created_by]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('Error creating event:', error);
      throw error;
    }
  }

  // Update event
  async updateEvent(eventId, eventData) {
    try {
      const { event_date, event_time, title, description } = eventData;
      
      const [result] = await pool.query(
        'UPDATE calendar_events SET event_date = ?, event_time = ?, title = ?, description = ? WHERE id = ?',
        [event_date, event_time, title, description, eventId]
      );
      
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating event:', error);
      throw error;
    }
  }

  // Hapus event
  async deleteEvent(eventId) {
    try {
      const [result] = await pool.query('DELETE FROM calendar_events WHERE id = ?', [eventId]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting event:', error);
      throw error;
    }
  }

  // Mendapatkan event hari ini
  async getTodayEvents() {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const [rows] = await pool.query(`
        SELECT 
          ce.*,
          u.pic_name as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date = ?
        ORDER BY ce.event_time
      `, [today]);
      
      return rows;
    } catch (error) {
      console.error('Error getting today events:', error);
      throw error;
    }
  }

  // Mendapatkan event minggu ini
  async getThisWeekEvents() {
    try {
      const today = new Date();
      const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
      const endOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 6));
      
      const startDate = startOfWeek.toISOString().split('T')[0];
      const endDate = endOfWeek.toISOString().split('T')[0];
      
      return await this.getEventsByDateRange(startDate, endDate);
    } catch (error) {
      console.error('Error getting this week events:', error);
      throw error;
    }
  }
}

module.exports = new CalendarModel();