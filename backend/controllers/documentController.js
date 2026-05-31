const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Document, TeacherData, User } = require('../models');

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/documents';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `doc-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only images and documents are allowed'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter
});

exports.uploadMiddleware = upload;

exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file uploaded' 
      });
    }

    const { category, subCategory, description } = req.body;
    
    // Get teacher ID from authenticated user
    const teacher = await TeacherData.findOne({ where: { userId: req.user.id } });
    
    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher profile not found' 
      });
    }

    const document = await Document.create({
      teacherId: teacher.id,
      category,
      subCategory,
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      description,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: { document }
    });
  } catch (error) {
    console.error('Upload document error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to upload document',
      error: error.message 
    });
  }
};

exports.getMyDocuments = async (req, res) => {
  try {
    const teacher = await TeacherData.findOne({ where: { userId: req.user.id } });
    
    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher profile not found' 
      });
    }

    const documents = await Document.findAll({
      where: { teacherId: teacher.id },
      order: [['uploadDate', 'DESC']]
    });

    res.json({
      success: true,
      data: { documents }
    });
  } catch (error) {
    console.error('Get my documents error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch documents',
      error: error.message 
    });
  }
};

exports.getAllDocuments = async (req, res) => {
  try {
    const { category, status, teacherId } = req.query;
    
    let whereClause = {};
    
    if (category) whereClause.category = category;
    if (status) whereClause.status = status;
    if (teacherId) whereClause.teacherId = teacherId;

    const documents = await Document.findAll({
      where: whereClause,
      include: [
        {
          model: TeacherData,
          as: 'teacher',
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['username', 'email']
            }
          ]
        },
        {
          model: User,
          as: 'reviewer',
          attributes: ['username']
        }
      ],
      order: [['uploadDate', 'DESC']]
    });

    res.json({
      success: true,
      data: { documents }
    });
  } catch (error) {
    console.error('Get all documents error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch documents',
      error: error.message 
    });
  }
};

exports.reviewDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, score, reviewNotes } = req.body;

    const document = await Document.findByPk(id);

    if (!document) {
      return res.status(404).json({ 
        success: false, 
        message: 'Document not found' 
      });
    }

    await document.update({
      status,
      score,
      reviewNotes,
      reviewedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Document reviewed successfully',
      data: { document }
    });
  } catch (error) {
    console.error('Review document error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to review document',
      error: error.message 
    });
  }
};

exports.deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;

    const document = await Document.findByPk(id);

    if (!document) {
      return res.status(404).json({ 
        success: false, 
        message: 'Document not found' 
      });
    }

    // Only allow deletion if pending or owner
    if (document.status !== 'pending' && req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Cannot delete reviewed documents' 
      });
    }

    // Delete file from filesystem
    if (fs.existsSync(document.filePath)) {
      fs.unlinkSync(document.filePath);
    }

    await document.destroy();

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete document',
      error: error.message 
    });
  }
};

exports.getDocumentById = async (req, res) => {
  try {
    const document = await Document.findByPk(req.params.id, {
      include: [
        {
          model: TeacherData,
          as: 'teacher',
          include: [{ model: User, as: 'user' }]
        }
      ]
    });

    if (!document) {
      return res.status(404).json({ 
        success: false, 
        message: 'Document not found' 
      });
    }

    res.json({
      success: true,
      data: { document }
    });
  } catch (error) {
    console.error('Get document by ID error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch document',
      error: error.message 
    });
  }
};
