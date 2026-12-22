module.exports = (sequelize, DataTypes) => {
  const LogStatus = sequelize.define(
    'LogStatus',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      pesanan_id: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.STRING(30), allowNull: false },
      keterangan: { type: DataTypes.STRING(255) },
      diubah_oleh: { type: DataTypes.INTEGER, allowNull: false },
    },
    { tableName: 'log_status', createdAt: 'created_at', updatedAt: false }
  );

  LogStatus.associate = (db) => {
    LogStatus.belongsTo(db.Pesanan, { foreignKey: 'pesanan_id' });
    LogStatus.belongsTo(db.User, { as: 'pengubah', foreignKey: 'diubah_oleh' });
  };

  return LogStatus;
};
