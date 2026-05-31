const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Kepala Sekolah and Admin can calculate and view evaluations
router.post('/calculate', roleCheck('admin', 'kepala_sekolah'), evaluationController.calculateSAWAndKMeans);
router.get('/results', roleCheck('admin', 'kepala_sekolah'), evaluationController.getEvaluationResults);
router.get('/cluster-summary', roleCheck('admin', 'kepala_sekolah'), evaluationController.getClusterSummary);
router.get('/top-teachers', roleCheck('admin', 'kepala_sekolah'), evaluationController.getTopTeachers);
router.put('/manual-scores', roleCheck('kepala_sekolah', 'admin'), evaluationController.updateManualScores);

module.exports = router;
