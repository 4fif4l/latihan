module.exports = (sequelize, DataTypes) => {
  const TeacherData = sequelize.define('TeacherData', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    fullName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    subject: {
      type: DataTypes.STRING,
      allowNull: false
    },
    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: false
    },
    education: {
      type: DataTypes.STRING,
      allowNull: false
    },
    gender: {
      type: DataTypes.ENUM('Laki-laki', 'Perempuan'),
      allowNull: false
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    teacherStatus: {
      type: DataTypes.ENUM('PNS', 'Honorer'),
      allowNull: false
    },
    faceData: {
      type: DataTypes.TEXT,
      comment: 'JSON string containing face descriptor for Face ID'
    },
    nip: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    tableName: 'teachers_data',
    timestamps: true
  });

  return TeacherData;
};
