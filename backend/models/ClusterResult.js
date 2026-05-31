module.exports = (sequelize, DataTypes) => {
  const ClusterResult = sequelize.define('ClusterResult', {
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
    scoreId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'scores',
        key: 'id'
      }
    },
    period: {
      type: DataTypes.STRING,
      allowNull: false
    },
    cluster: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '1=Sangat Baik, 2=Baik, 3=Butuh Pembinaan'
    },
    clusterLabel: {
      type: DataTypes.ENUM('Sangat Baik', 'Baik', 'Butuh Pembinaan'),
      allowNull: false
    },
    centroidDistance: {
      type: DataTypes.FLOAT,
      comment: 'Distance to cluster centroid'
    }
  }, {
    tableName: 'clusters_result',
    timestamps: true
  });

  return ClusterResult;
};
