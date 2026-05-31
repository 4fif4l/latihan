module.exports = (sequelize, DataTypes) => {
  const Document = sequelize.define('Document', {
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
    category: {
      type: DataTypes.ENUM('kompetensi', 'pedagogik', 'bukti_mengajar'),
      allowNull: false
    },
    subCategory: {
      type: DataTypes.STRING,
      comment: 'e.g., SK Mengajar, Karya Ilmiah, Sertifikat, RPP, Modul Ajar'
    },
    fileName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    filePath: {
      type: DataTypes.STRING,
      allowNull: false
    },
    fileSize: {
      type: DataTypes.INTEGER,
      comment: 'File size in bytes'
    },
    mimeType: {
      type: DataTypes.STRING
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    uploadDate: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'pending'
    },
    reviewedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'ID of kepala_sekolah who reviewed'
    },
    reviewNotes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    score: {
      type: DataTypes.FLOAT,
      allowNull: true,
      comment: 'Score given by kepala_sekolah'
    }
  }, {
    tableName: 'documents',
    timestamps: true
  });

  return Document;
};
