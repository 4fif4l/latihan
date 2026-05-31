const { Attendance, TeacherData, User } = require('../models');
const { spawn } = require('child_process');
const path = require('path');

exports.checkIn = async (req, res) => {
  try {
    const { teacherId, faceData, checkInTime } = req.body;

    // Find teacher
    const teacher = await TeacherData.findByPk(teacherId);
    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher not found' 
      });
    }

    const today = new Date().toISOString().split('T')[0];
    
    // Check if already checked in today
    const existingAttendance = await Attendance.findOne({
      where: { teacherId, date: today }
    });

    if (existingAttendance) {
      return res.status(400).json({ 
        success: false, 
        message: 'Already checked in today' 
      });
    }

    // Verify face (in production, use face-api.js or similar)
    // For now, we'll accept the faceData if provided
    const isFaceVerified = !!faceData;

    // Calculate attendance score based on time
    // School start time assumed to be 07:00
    const checkIn = checkInTime ? new Date(`1970-01-01T${checkInTime}`) : new Date();
    const schoolStartTime = new Date('1970-01-01T07:00:00');
    
    const diffMinutes = (checkIn - schoolStartTime) / 1000 / 60;
    
    let status = 'hadir';
    let attendanceScore = 100;

    if (diffMinutes > 15) {
      status = 'terlambat';
      attendanceScore = 50;
    }

    const attendance = await Attendance.create({
      teacherId,
      date: today,
      checkInTime: checkIn.toTimeString().split(' ')[0],
      status,
      attendanceScore,
      faceVerified: isFaceVerified
    });

    res.status(201).json({
      success: true,
      message: `Check-in successful. Status: ${status}`,
      data: { attendance }
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to check in',
      error: error.message 
    });
  }
};

exports.checkOut = async (req, res) => {
  try {
    const { teacherId, checkOutTime } = req.body;

    const today = new Date().toISOString().split('T')[0];
    
    const attendance = await Attendance.findOne({
      where: { teacherId, date: today }
    });

    if (!attendance) {
      return res.status(404).json({ 
        success: false, 
        message: 'No check-in found for today' 
      });
    }

    if (attendance.checkOutTime) {
      return res.status(400).json({ 
        success: false, 
        message: 'Already checked out today' 
      });
    }

    const checkOut = checkOutTime ? new Date(`1970-01-01T${checkOutTime}`) : new Date();
    
    await attendance.update({
      checkOutTime: checkOut.toTimeString().split(' ')[0]
    });

    res.json({
      success: true,
      message: 'Check-out successful',
      data: { attendance }
    });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to check out',
      error: error.message 
    });
  }
};

exports.getMyAttendance = async (req, res) => {
  try {
    const teacher = await TeacherData.findOne({ where: { userId: req.user.id } });
    
    if (!teacher) {
      return res.status(404).json({ 
        success: false, 
        message: 'Teacher profile not found' 
      });
    }

    const attendances = await Attendance.findAll({
      where: { teacherId: teacher.id },
      order: [['date', 'DESC']],
      limit: 30
    });

    res.json({
      success: true,
      data: { attendances }
    });
  } catch (error) {
    console.error('Get my attendance error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch attendance',
      error: error.message 
    });
  }
};

exports.getAllAttendance = async (req, res) => {
  try {
    const { period, teacherId } = req.query;
    
    let whereClause = {};
    
    if (period) {
      whereClause.date = { [require('sequelize').Op.like]: `${period}%` };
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
    console.error('Get all attendance error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch attendance',
      error: error.message 
    });
  }
};

exports.getDailySummary = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const todayAttendance = await Attendance.findAll({
      where: { date: today },
      include: [{ model: TeacherData, as: 'teacher' }]
    });

    const summary = {
      total: todayAttendance.length,
      hadir: todayAttendance.filter(a => a.status === 'hadir').length,
      terlambat: todayAttendance.filter(a => a.status === 'terlambat').length,
      alpha: todayAttendance.filter(a => a.status === 'alpha').length,
      izin: todayAttendance.filter(a => a.status === 'izin').length,
      sakit: todayAttendance.filter(a => a.status === 'sakit').length
    };

    res.json({
      success: true,
      data: { summary, date: today }
    });
  } catch (error) {
    console.error('Get daily summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch daily summary',
      error: error.message 
    });
  }
};

exports.calculateMonthlyScore = async (req, res) => {
  try {
    const { teacherId, year, month } = req.params;
    
    const startDate = `${year}-${month.padStart(2, '0')}-01`;
    const endDate = `${year}-${month.padStart(2, '0')}-31`;

    const attendances = await Attendance.findAll({
      where: {
        teacherId,
        date: {
          [require('sequelize').Op.between]: [startDate, endDate]
        }
      }
    });

    if (attendances.length === 0) {
      return res.json({
        success: true,
        data: { averageScore: 0, totalDays: 0 }
      });
    }

    const totalScore = attendances.reduce((sum, a) => sum + (a.attendanceScore || 0), 0);
    const averageScore = totalScore / attendances.length;

    res.json({
      success: true,
      data: { 
        averageScore: parseFloat(averageScore.toFixed(2)),
        totalDays: attendances.length,
        details: attendances
      }
    });
  } catch (error) {
    console.error('Calculate monthly score error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to calculate monthly score',
      error: error.message 
    });
  }
};
