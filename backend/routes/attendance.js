const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Teacher routes
router.post('/checkin', attendanceController.checkIn);
router.post('/checkout', attendanceController.checkOut);
router.get('/my', attendanceController.getMyAttendance);

// Admin and Kepala Sekolah routes
router.get('/', roleCheck('admin', 'kepala_sekolah'), attendanceController.getAllAttendance);
router.get('/daily-summary', roleCheck('admin', 'kepala_sekolah'), attendanceController.getDailySummary);
router.get('/monthly-score/:teacherId/:year/:month', roleCheck('admin', 'kepala_sekolah'), attendanceController.calculateMonthlyScore);

module.exports = router;
