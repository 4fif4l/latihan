const { TeacherData, User, Attendance } = require('../models');

exports.getAllTeachers = async (req, res) => {
  try {
    const teachers = await TeacherData.findAll({
      include: [
        { 
          model: User, 
          as: 'user',
          attributes: ['id', 'username', 'email', 'role', 'isActive', 'lastLogin']
        },
        {
          model: Attendance,
          as: 'attendances',
          limit: 1,
          order: [['date', 'DESC']]
        }
      ]
    });

    res.json({
      success: true,
      data: { teachers }
    });
  } catch (error) {
    console.error('Get all teachers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch teachers',
      error: error.message 
    });
  }
};

exports.getTeacherById = async (req, res) => {
  try {
    const teacher = await TeacherData.findByPk(req.params.id, {
      include: [
        { 
          model: User, 
          as: 'user',
          attributes: ['id', 'username', 'email', 'role', 'isActive']
        }
      ]
    });

    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher not found' 
      });
    }

    res.json({
      success: true,
      data: { teacher }
    });
  } catch (error) {
    console.error('Get teacher by ID error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch teacher',
      error: error.message 
    });
  }
};

exports.createTeacher = async (req, res) => {
  try {
    const { 
      userId, fullName, subject, phoneNumber, education, 
      gender, address, teacherStatus, faceData, nip 
    } = req.body;

    // Check if user exists and is a guru
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    if (user.role !== 'guru') {
      return res.status(400).json({ 
        success: false, 
        message: 'User must have role "guru"' 
      });
    }

    // Check if teacher data already exists for this user
    const existingTeacher = await TeacherData.findOne({ where: { userId } });
    if (existingTeacher) {
      return res.status(400).json({ 
        success: false, 
        message: 'Teacher data already exists for this user' 
      });
    }

    const teacher = await TeacherData.create({
      userId,
      fullName,
      subject,
      phoneNumber,
      education,
      gender,
      address,
      teacherStatus,
      faceData: faceData ? JSON.stringify(faceData) : null,
      nip
    });

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      data: { teacher }
    });
  } catch (error) {
    console.error('Create teacher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create teacher',
      error: error.message 
    });
  }
};

exports.updateTeacher = async (req, res) => {
  try {
    const teacher = await TeacherData.findByPk(req.params.id);

    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher not found' 
      });
    }

    await teacher.update(req.body);

    res.json({
      success: true,
      message: 'Teacher updated successfully',
      data: { teacher }
    });
  } catch (error) {
    console.error('Update teacher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update teacher',
      error: error.message 
    });
  }
};

exports.deleteTeacher = async (req, res) => {
  try {
    const teacher = await TeacherData.findByPk(req.params.id);

    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher not found' 
      });
    }

    // Deactivate associated user instead of deleting
    const user = await User.findByPk(teacher.userId);
    if (user) {
      await user.update({ isActive: false });
    }

    await teacher.destroy();

    res.json({
      success: true,
      message: 'Teacher deleted successfully'
    });
  } catch (error) {
    console.error('Delete teacher error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete teacher',
      error: error.message 
    });
  }
};

exports.getMyProfile = async (req, res) => {
  try {
    const teacher = await TeacherData.findOne({
      where: { userId: req.user.id },
      include: [
        { 
          model: User, 
          as: 'user',
          attributes: ['id', 'username', 'email', 'role']
        }
      ]
    });

    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher profile not found' 
      });
    }

    res.json({
      success: true,
      data: { teacher }
    });
  } catch (error) {
    console.error('Get my profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile',
      error: error.message 
    });
  }
};

exports.updateMyProfile = async (req, res) => {
  try {
    const teacher = await TeacherData.findOne({
      where: { userId: req.user.id }
    });

    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher profile not found' 
      });
    }

    // Handle faceData separately (it's stored as JSON string)
    const updateData = { ...req.body };
    if (updateData.faceData && typeof updateData.faceData === 'object') {
      updateData.faceData = JSON.stringify(updateData.faceData);
    }

    await teacher.update(updateData);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { teacher }
    });
  } catch (error) {
    console.error('Update my profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile',
      error: error.message 
    });
  }
};
