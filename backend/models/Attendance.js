module.exports = (sequelize, DataTypes) => {
  const Attendance = sequelize.define('Attendance', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    teacherId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'teachers_data',
        key: 'id'
      }
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    checkInTime: {
      type: DataTypes.TIME,
      allowNull: true
    },
    checkOutTime: {
      type: DataTypes.TIME,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('hadir', 'terlambat', 'alpha', 'izin', 'sakit'),
      defaultValue: 'alpha'
    },
    attendanceScore: {
      type: DataTypes.FLOAT,
      comment: '100 for on-time, 50 for late (>15 min)'
    },
    faceVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'attendance',
    timestamps: true,
    indexes: [
      {
        fields: ['teacherId', 'date'],
        unique: true
      }
    ]
  });

  return Attendance;
};
