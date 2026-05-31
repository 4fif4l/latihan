const express = require('express');
const router = express.Router();
const teacherController = require('../controllers/teacherController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Admin and Kepala Sekolah can view all teachers
router.get('/', roleCheck('admin', 'kepala_sekolah'), teacherController.getAllTeachers);
router.get('/:id', roleCheck('admin', 'kepala_sekolah'), teacherController.getTeacherById);

// Admin can create, update, delete teachers
router.post('/', roleCheck('admin'), teacherController.createTeacher);
router.put('/:id', roleCheck('admin'), teacherController.updateTeacher);
router.delete('/:id', roleCheck('admin'), teacherController.deleteTeacher);

// Teachers can view and update their own profile
router.get('/me/profile', teacherController.getMyProfile);
router.put('/me/profile', teacherController.updateMyProfile);

module.exports = router;
