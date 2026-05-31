const { User, TeacherData, Attendance, Score, ClusterResult } = require('../models');
const { Op } = require('sequelize');

exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalGuru = await User.count({ where: { role: 'guru' } });
    const totalKepalaSekolah = await User.count({ where: { role: 'kepala_sekolah' } });
    const totalAdmin = await User.count({ where: { role: 'admin' } });

    // Today's attendance summary
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = await Attendance.findAll({
      where: { date: today }
    });

    const attendanceSummary = {
      hadir: todayAttendance.filter(a => a.status === 'hadir').length,
      terlambat: todayAttendance.filter(a => a.status === 'terlambat').length,
      alpha: todayAttendance.filter(a => a.status === 'alpha').length,
      total: todayAttendance.length
    };

    // Recent evaluations
    const recentScores = await Score.count();
    const recentClusters = await ClusterResult.count();

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalGuru,
          totalKepalaSekolah,
          totalAdmin
        },
        attendance: attendanceSummary,
        evaluations: {
          totalScores: recentScores,
          totalClusters: recentClusters
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch dashboard stats',
      error: error.message 
    });
  }
};

exports.getCriteriaWeights = async (req, res) => {
  try {
    const { CriteriaWeight } = require('../models');
    
    const weights = await CriteriaWeight.findAll({
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: { weights }
    });
  } catch (error) {
    console.error('Get criteria weights error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch criteria weights',
      error: error.message 
    });
  }
};

exports.setCriteriaWeights = async (req, res) => {
  try {
    const { weights } = req.body;

    if (!Array.isArray(weights)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Weights must be an array' 
      });
    }

    const { CriteriaWeight } = require('../models');
    const { sequelize } = require('../models');

    const transaction = await sequelize.transaction();

    try {
      // Deactivate all existing weights
      await CriteriaWeight.update(
        { isActive: false },
        { where: {}, transaction }
      );

      // Create new weights
      for (const weight of weights) {
        await CriteriaWeight.create({
          criteriaName: weight.criteriaName,
          weight: weight.weight,
          description: weight.description,
          isActive: true
        }, { transaction });
      }

      await transaction.commit();

      const updatedWeights = await CriteriaWeight.findAll({
        where: { isActive: true }
      });

      res.json({
        success: true,
        message: 'Criteria weights updated successfully',
        data: { weights: updatedWeights }
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Set criteria weights error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to set criteria weights',
      error: error.message 
    });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { username, email, password, role, teacherData } = req.body;

    const { User, TeacherData } = require('../models');
    const { sequelize } = require('../models');

    const transaction = await sequelize.transaction();

    try {
      const user = await User.create({
        username,
        email,
        password,
        role
      }, { transaction });

      if (role === 'guru' && teacherData) {
        await TeacherData.create({
          userId: user.id,
          ...teacherData
        }, { transaction });
      }

      await transaction.commit();

      const createdUser = await User.findByPk(user.id, {
        include: [{ model: TeacherData, as: 'teacherData' }]
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: { user: createdUser }
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create user',
      error: error.message 
    });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      include: [
        {
          model: TeacherData,
          as: 'teacherData'
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: { users }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch users',
      error: error.message 
    });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    await user.update({ isActive });

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user }
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update user status',
      error: error.message 
    });
  }
};

exports.getAttendanceReport = async (req, res) => {
  try {
    const { startDate, endDate, teacherId } = req.query;

    let whereClause = {};
    
    if (startDate && endDate) {
      whereClause.date = {
        [Op.between]: [startDate, endDate]
      };
    }

    if (teacherId) {
      whereClause.teacherId = teacherId;
    }

    const attendances = await Attendance.findAll({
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
        }
      ],
      order: [['date', 'DESC']]
    });

    res.json({
      success: true,
      data: { attendances }
    });
  } catch (error) {
    console.error('Get attendance report error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch attendance report',
      error: error.message 
    });
  }
};
