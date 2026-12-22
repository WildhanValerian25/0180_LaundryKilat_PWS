module.exports = (sequelize, DataTypes) => {
  const Layanan = sequelize.define(
    'Layanan',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      nama_layanan: { type: DataTypes.STRING(100), allowNull: false },
      durasi_jam: { type: DataTypes.INTEGER, allowNull: false },
      harga_per_kg: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        // PostgreSQL mengirim DECIMAL sebagai teks, jadi diubah ke angka
        get() {
          return Number(this.getDataValue('harga_per_kg'));
        },
      },
      deskripsi: { type: DataTypes.TEXT },
    },
    { tableName: 'layanan_express', createdAt: 'created_at', updatedAt: false }
  );

  Layanan.associate = (db) => {
    Layanan.hasMany(db.Pesanan, { foreignKey: 'layanan_id' });
  };

  return Layanan;
};
