module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      nama: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      password: { type: DataTypes.STRING(255), allowNull: false },
      no_hp: { type: DataTypes.STRING(20) },
      role: {
        type: DataTypes.ENUM('admin', 'kurir', 'pelanggan'),
        allowNull: false,
        defaultValue: 'pelanggan',
      },
    },
    { tableName: 'users', createdAt: 'created_at', updatedAt: false }
  );

  User.associate = (db) => {
    User.hasMany(db.RefreshToken, { foreignKey: 'user_id' });
    User.hasMany(db.Alamat, { foreignKey: 'user_id' });
    User.hasMany(db.Pesanan, { foreignKey: 'pelanggan_id' });
    User.hasMany(db.Jadwal, { foreignKey: 'kurir_id' });
  };

  return User;
};
