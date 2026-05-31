const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require admin authentication
router.use(auth);
router.use(roleCheck('admin'));

router.get('/dashboard', adminController.getDashboardStats);
router.get('/users', adminController.getAllUsers);
router.post('/users', adminController.createUser);
router.put('/users/:id/status', adminController.toggleUserStatus);

router.get('/criteria-weights', adminController.getCriteriaWeights);
router.post('/criteria-weights', adminController.setCriteriaWeights);

router.get('/attendance-report', adminController.getAttendanceReport);

module.exports = router;
