const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// Routes untuk admin only (calendar access removed from CS)
router.get('/', isAuthenticated, isAdmin, calendarController.getAllEvents);
router.get('/today', isAuthenticated, isAdmin, calendarController.getTodayEvents);
router.get('/this-week', isAuthenticated, isAdmin, calendarController.getThisWeekEvents);
router.get('/range', isAuthenticated, isAdmin, calendarController.getEventsByDateRange);
router.get('/date/:date', isAuthenticated, isAdmin, calendarController.getEventsByDate);
router.get('/:id', isAuthenticated, isAdmin, calendarController.getEventById);

// Routes untuk admin only (create, update, delete)
router.post('/', isAuthenticated, isAdmin, calendarController.createEvent);
router.put('/:id', isAuthenticated, isAdmin, calendarController.updateEvent);
router.delete('/:id', isAuthenticated, isAdmin, calendarController.deleteEvent);

module.exports = router;