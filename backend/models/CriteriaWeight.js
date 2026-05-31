module.exports = (sequelize, DataTypes) => {
  const CriteriaWeight = sequelize.define('CriteriaWeight', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    criteriaName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'e.g., Kehadiran, Pedagogik, Profesional, Kompetensi, Sosial'
    },
    weight: {
      type: DataTypes.FLOAT,
      allowNull: false,
      comment: 'Percentage weight (e.g., 20 for 20%)'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'criteria_weights',
    timestamps: true
  });

  return CriteriaWeight;
};
