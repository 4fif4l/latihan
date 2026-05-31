const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// All routes require authentication
router.use(auth);

// Teacher routes - upload and view own documents
router.post('/upload', documentController.uploadMiddleware.single('file'), documentController.uploadDocument);
router.get('/my', documentController.getMyDocuments);

// Kepala Sekolah and Admin routes
router.get('/', roleCheck('admin', 'kepala_sekolah'), documentController.getAllDocuments);
router.get('/:id', roleCheck('admin', 'kepala_sekolah'), documentController.getDocumentById);
router.put('/:id/review', roleCheck('kepala_sekolah', 'admin'), documentController.reviewDocument);
router.delete('/:id', roleCheck('admin'), documentController.deleteDocument);

module.exports = router;
