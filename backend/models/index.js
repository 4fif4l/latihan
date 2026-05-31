const sequelize = require('../config/database');
const { DataTypes } = require('sequelize');

// Import models
const User = require('./User')(sequelize, DataTypes);
const TeacherData = require('./TeacherData')(sequelize, DataTypes);
const Attendance = require('./Attendance')(sequelize, DataTypes);
const Document = require('./Document')(sequelize, DataTypes);
const CriteriaWeight = require('./CriteriaWeight')(sequelize, DataTypes);
const Score = require('./Score')(sequelize, DataTypes);
const ClusterResult = require('./ClusterResult')(sequelize, DataTypes);

// Define associations
User.hasOne(TeacherData, { foreignKey: 'userId', as: 'teacherData' });
TeacherData.belongsTo(User, { foreignKey: 'userId', as: 'user' });

TeacherData.hasMany(Attendance, { foreignKey: 'teacherId', as: 'attendances' });
Attendance.belongsTo(TeacherData, { foreignKey: 'teacherId', as: 'teacher' });

TeacherData.hasMany(Document, { foreignKey: 'teacherId', as: 'documents' });
Document.belongsTo(TeacherData, { foreignKey: 'teacherId', as: 'teacher' });

TeacherData.hasMany(Score, { foreignKey: 'teacherId', as: 'scores' });
Score.belongsTo(TeacherData, { foreignKey: 'teacherId', as: 'teacher' });

TeacherData.hasMany(ClusterResult, { foreignKey: 'teacherId', as: 'clusterResults' });
ClusterResult.belongsTo(TeacherData, { foreignKey: 'teacherId', as: 'teacher' });

Score.hasMany(ClusterResult, { foreignKey: 'scoreId', as: 'clusterResults' });
ClusterResult.belongsTo(Score, { foreignKey: 'scoreId', as: 'score' });

Document.belongsTo(User, { foreignKey: 'reviewedBy', as: 'reviewer' });

// Sync database
const syncDatabase = async () => {
  try {
    await sequelize.sync({ alter: true });
    console.log('Database synchronized successfully');
  } catch (error) {
    console.error('Error synchronizing database:', error);
  }
};

module.exports = {
  sequelize,
  User,
  TeacherData,
  Attendance,
  Document,
  CriteriaWeight,
  Score,
  ClusterResult,
  syncDatabase
};
