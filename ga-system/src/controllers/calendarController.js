const db = require('../config/database');

class CalendarController {
  // Get all calendar events
  static async getAllEvents(req, res) {
    try {
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Only admin and CS can access calendar
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can access calendar' });
      }

      const [events] = await db.execute(`
        SELECT ce.*, u.username as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        ORDER BY ce.event_date ASC, ce.event_time ASC
      `);

      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get events by date
  static async getEventsByDate(req, res) {
    try {
      const { date } = req.params;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Only admin and CS can access calendar
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can access calendar' });
      }

      const [events] = await db.execute(`
        SELECT ce.*, u.username as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date = ?
        ORDER BY ce.event_time ASC
      `, [date]);

      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching events by date:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Create new event
  static async createEvent(req, res) {
    try {
      const { event_date, event_time, title, description } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      const createdBy = user.id;

      // Only admin and CS can create events
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can create events' });
      }

      // Validate required fields
      if (!event_date || !event_time || !title) {
        return res.status(400).json({ success: false, message: 'Date, time, and title are required' });
      }

      await db.execute(
        'INSERT INTO calendar_events (event_date, event_time, title, description, created_by) VALUES (?, ?, ?, ?, ?)',
        [event_date, event_time, title, description, createdBy]
      );

      res.json({ success: true, message: 'Event created successfully' });
    } catch (error) {
      console.error('Error creating event:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Update event
  static async updateEvent(req, res) {
    try {
      const { id } = req.params;
      const { event_date, event_time, title, description } = req.body;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      const createdBy = user.id;

      // Only admin and CS can update events
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can update events' });
      }

      // Check if event exists
      const [events] = await db.execute('SELECT * FROM calendar_events WHERE id = ?', [id]);
      if (events.length === 0) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }

      await db.execute(
        'UPDATE calendar_events SET event_date = ?, event_time = ?, title = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [event_date, event_time, title, description, id]
      );

      res.json({ success: true, message: 'Event updated successfully' });
    } catch (error) {
      console.error('Error updating event:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Delete event
  static async deleteEvent(req, res) {
    try {
      const { id } = req.params;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';
      const createdBy = user.id;

      // Only admin and CS can delete events
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can delete events' });
      }

      // Check if event exists
      const [events] = await db.execute('SELECT * FROM calendar_events WHERE id = ?', [id]);
      if (events.length === 0) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }

      await db.execute('DELETE FROM calendar_events WHERE id = ?', [id]);

      res.json({ success: true, message: 'Event deleted successfully' });
    } catch (error) {
      console.error('Error deleting event:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get today's events
  static async getTodayEvents(req, res) {
    try {
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Only admin and CS can access calendar
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can access calendar' });
      }

      const today = new Date().toISOString().split('T')[0];
      const [events] = await db.execute(`
        SELECT ce.*, u.username as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date = ?
        ORDER BY ce.event_time ASC
      `, [today]);

      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching today events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get this week's events
  static async getThisWeekEvents(req, res) {
    try {
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Only admin and CS can access calendar
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can access calendar' });
      }

      const today = new Date();
      const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
      const endOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 6));
      
      const startDate = startOfWeek.toISOString().split('T')[0];
      const endDate = endOfWeek.toISOString().split('T')[0];

      const [events] = await db.execute(`
        SELECT ce.*, u.username as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date BETWEEN ? AND ?
        ORDER BY ce.event_date ASC, ce.event_time ASC
      `, [startDate, endDate]);

      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching this week events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get events by date range
  static async getEventsByDateRange(req, res) {
    try {
      const { startDate, endDate } = req.query;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Only admin and CS can access calendar
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can access calendar' });
      }

      if (!startDate || !endDate) {
        return res.status(400).json({ success: false, message: 'Start date and end date are required' });
      }

      const [events] = await db.execute(`
        SELECT ce.*, u.username as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.event_date BETWEEN ? AND ?
        ORDER BY ce.event_date ASC, ce.event_time ASC
      `, [startDate, endDate]);

      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching events by date range:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // Get event by ID
  static async getEventById(req, res) {
    try {
      const { id } = req.params;
      const user = req.session.user || req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
      }
      
      const userRole = user.role_id === 1 ? 'admin' : user.role_id === 2 ? 'cs' : 'user';

      // Only admin and CS can access calendar
      if (!['admin', 'cs'].includes(userRole)) {
        return res.status(403).json({ success: false, message: 'Only admin and CS can access calendar' });
      }

      const [events] = await db.execute(`
        SELECT ce.*, u.username as created_by_name
        FROM calendar_events ce
        LEFT JOIN users u ON ce.created_by = u.id
        WHERE ce.id = ?
      `, [id]);

      if (events.length === 0) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }

      res.json({ success: true, data: events[0] });
    } catch (error) {
      console.error('Error fetching event by ID:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

}

module.exports = CalendarController;