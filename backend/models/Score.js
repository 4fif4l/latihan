module.exports = (sequelize, DataTypes) => {
  const Score = sequelize.define('Score', {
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
    period: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'e.g., 2024-01, 2024-Semester1'
    },
    kehadiranScore: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    pedagogikScore: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    profesionalScore: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    kompetensiScore: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    sosialScore: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    totalScore: {
      type: DataTypes.FLOAT,
      comment: 'Final SAW score'
    },
    rank: {
      type: DataTypes.INTEGER,
      comment: 'Rank based on SAW scoring'
    }
  }, {
    tableName: 'scores',
    timestamps: true,
    indexes: [
      {
        fields: ['teacherId', 'period'],
        unique: true
      }
    ]
  });

  return Score;
};
