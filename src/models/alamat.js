module.exports = (sequelize, DataTypes) => {
  const Alamat = sequelize.define(
    'Alamat',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      label: { type: DataTypes.STRING(50), allowNull: false },
      alamat_lengkap: { type: DataTypes.TEXT, allowNull: false },
      catatan: { type: DataTypes.STRING(255) },
    },
    { tableName: 'alamat', timestamps: false }
  );

  Alamat.associate = (db) => {
    Alamat.belongsTo(db.User, { foreignKey: 'user_id' });
    Alamat.hasMany(db.Pesanan, { foreignKey: 'alamat_id' });
  };

  return Alamat;
};
