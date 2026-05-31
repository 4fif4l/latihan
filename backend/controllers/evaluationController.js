const { Score, ClusterResult, TeacherData, User, Document, Attendance, CriteriaWeight } = require('../models');
const { spawn } = require('child_process');
const path = require('path');
const { Op } = require('sequelize');

exports.calculateSAWAndKMeans = async (req, res) => {
  try {
    const { period } = req.body;

    if (!period) {
      return res.status(400).json({ 
        success: false, 
        message: 'Period is required (e.g., 2024-01)' 
      });
    }

    // Get all teachers
    const teachers = await TeacherData.findAll();
    
    if (teachers.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'No teachers found' 
      });
    }

    // Get active weights
    const weights = await CriteriaWeight.findAll({ where: { isActive: true } });
    
    if (weights.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No criteria weights configured' 
      });
    }

    // Prepare data for Python script
    const teacherData = [];
    
    for (const teacher of teachers) {
      // Calculate attendance score for the period
      const attendances = await Attendance.findAll({
        where: {
          teacherId: teacher.id,
          date: { [Op.like]: `${period}%` }
        }
      });

      let kehadiranScore = 0;
      if (attendances.length > 0) {
        const totalScore = attendances.reduce((sum, a) => sum + (a.attendanceScore || 0), 0);
        kehadiranScore = totalScore / attendances.length;
      }

      // Get pedagogik score from reviewed documents
      const pedagogikDocs = await Document.findAll({
        where: {
          teacherId: teacher.id,
          category: 'pedagogik',
          status: 'approved'
        }
      });

      let pedagogikScore = 0;
      if (pedagogikDocs.length > 0) {
        const totalDocScore = pedagogikDocs.reduce((sum, d) => sum + (d.score || 0), 0);
        pedagogikScore = totalDocScore / pedagogikDocs.length;
      }

      // Get kompetensi score from reviewed documents
      const kompetensiDocs = await Document.findAll({
        where: {
          teacherId: teacher.id,
          category: 'kompetensi',
          status: 'approved'
        }
      });

      let kompetensiScore = 0;
      if (kompetensiDocs.length > 0) {
        const totalDocScore = kompetensiDocs.reduce((sum, d) => sum + (d.score || 0), 0);
        kompetensiScore = totalDocScore / kompetensiDocs.length;
      }

      // For now, set default values for profesional and sosial
      // These would be manually entered by kepala_sekolah
      const profesionalScore = 75; // Default placeholder
      const sosialScore = 75; // Default placeholder

      teacherData.push({
        teacherId: teacher.id,
        fullName: teacher.fullName,
        kehadiran: kehadiranScore,
        pedagogik: pedagogikScore || 75,
        profesional: profesionalScore,
        kompetensi: kompetensiScore || 75,
        sosial: sosialScore
      });
    }

    // Prepare weight data
    const weightData = weights.map(w => ({
      name: w.criteriaName,
      weight: w.weight
    }));

    // Call Python script for SAW and K-Means calculation
    const pythonScriptPath = path.join(__dirname, '../../python-engine/hybrid_calculation.py');
    
    const inputData = {
      teachers: teacherData,
      weights: weightData,
      period
    };

    const pythonProcess = spawn('python3', [pythonScriptPath, JSON.stringify(inputData)]);

    let resultData = '';
    let errorData = '';

    pythonProcess.stdout.on('data', (data) => {
      resultData += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorData += data.toString();
    });

    pythonProcess.on('close', async (code) => {
      if (code !== 0) {
        console.error('Python script error:', errorData);
        return res.status(500).json({ 
          success: false, 
          message: 'Failed to calculate scores',
          error: errorData 
        });
      }

      try {
        const results = JSON.parse(resultData);
        
        // Save scores to database
        for (const result of results.scores) {
          await Score.findOrCreate({
            where: { teacherId: result.teacherId, period },
            defaults: {
              teacherId: result.teacherId,
              period,
              kehadiranScore: result.kehadiran,
              pedagogikScore: result.pedagogik,
              profesionalScore: result.profesional,
              kompetensiScore: result.kompetensi,
              sosialScore: result.sosial,
              totalScore: result.totalScore,
              rank: result.rank
            }
          });
        }

        // Save cluster results
        for (const cluster of results.clusters) {
          await ClusterResult.findOrCreate({
            where: { teacherId: cluster.teacherId, period },
            defaults: {
              teacherId: cluster.teacherId,
              period,
              cluster: cluster.cluster,
              clusterLabel: cluster.clusterLabel,
              centroidDistance: cluster.centroidDistance
            }
          });
        }

        res.json({
          success: true,
          message: 'SAW and K-Means calculation completed',
          data: results
        });
      } catch (error) {
        console.error('Parse results error:', error);
        res.status(500).json({ 
          success: false, 
          message: 'Failed to process results',
          error: error.message 
        });
      }
    });

  } catch (error) {
    console.error('Calculate SAW and K-Means error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to start calculation',
      error: error.message 
    });
  }
};

exports.getEvaluationResults = async (req, res) => {
  try {
    const { period } = req.query;

    let whereClause = {};
    if (period) {
      whereClause.period = period;
    }

    const scores = await Score.findAll({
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
      order: [['totalScore', 'DESC']]
    });

    const clusters = await ClusterResult.findAll({
      where: whereClause,
      include: [
        {
          model: TeacherData,
          as: 'teacher'
        }
      ]
    });

    res.json({
      success: true,
      data: { scores, clusters }
    });
  } catch (error) {
    console.error('Get evaluation results error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch evaluation results',
      error: error.message 
    });
  }
};

exports.getClusterSummary = async (req, res) => {
  try {
    const { period } = req.query;

    let whereClause = {};
    if (period) {
      whereClause.period = period;
    }

    const clusters = await ClusterResult.findAll({
      where: whereClause
    });

    const summary = {
      sangatBaik: clusters.filter(c => c.cluster === 1).length,
      baik: clusters.filter(c => c.cluster === 2).length,
      butuhPembinaan: clusters.filter(c => c.cluster === 3).length,
      total: clusters.length
    };

    res.json({
      success: true,
      data: { summary }
    });
  } catch (error) {
    console.error('Get cluster summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch cluster summary',
      error: error.message 
    });
  }
};

exports.getTopTeachers = async (req, res) => {
  try {
    const { period, limit = 10 } = req.query;

    let whereClause = {};
    if (period) {
      whereClause.period = period;
    }

    const topTeachers = await Score.findAll({
      where: whereClause,
      include: [
        {
          model: TeacherData,
          as: 'teacher'
        }
      ],
      order: [['totalScore', 'DESC']],
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: { topTeachers }
    });
  } catch (error) {
    console.error('Get top teachers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch top teachers',
      error: error.message 
    });
  }
};

exports.updateManualScores = async (req, res) => {
  try {
    const { teacherId, period, profesionalScore, sosialScore } = req.body;

    let score = await Score.findOne({
      where: { teacherId, period }
    });

    if (!score) {
      return res.status(404).json({ 
        success: false, 
        message: 'Score record not found' 
      });
    }

    await score.update({
      profesionalScore: profesionalScore !== undefined ? profesionalScore : score.profesionalScore,
      sosialScore: sosialScore !== undefined ? sosialScore : score.sosialScore
    });

    res.json({
      success: true,
      message: 'Scores updated successfully',
      data: { score }
    });
  } catch (error) {
    console.error('Update manual scores error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update scores',
      error: error.message 
    });
  }
};
