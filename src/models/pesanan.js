const { STATUS_VALID } = require('../utils/statusPesanan');

// PostgreSQL mengirim DECIMAL sebagai teks, jadi diubah ke angka (null tetap null)
const angka = (kolom) =>
  function get() {
    const nilai = this.getDataValue(kolom);
    return nilai === null || nilai === undefined ? null : Number(nilai);
  };

module.exports = (sequelize, DataTypes) => {
  const Pesanan = sequelize.define(
    'Pesanan',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      pelanggan_id: { type: DataTypes.INTEGER, allowNull: false },
      layanan_id: { type: DataTypes.INTEGER, allowNull: false },
      alamat_id: { type: DataTypes.INTEGER, allowNull: false },
      berat_kg: { type: DataTypes.DECIMAL(5, 2), get: angka('berat_kg') },
      total_harga: { type: DataTypes.DECIMAL(10, 2), get: angka('total_harga') },
      status: {
        type: DataTypes.ENUM(...STATUS_VALID),
        allowNull: false,
        defaultValue: 'menunggu_jemput',
      },
      estimasi_selesai: { type: DataTypes.DATE },
      catatan: { type: DataTypes.STRING(255) },
    },
    { tableName: 'pesanan', createdAt: 'created_at', updatedAt: 'updated_at' }
  );

  Pesanan.associate = (db) => {
    Pesanan.belongsTo(db.User, { as: 'pelanggan', foreignKey: 'pelanggan_id' });
    Pesanan.belongsTo(db.Layanan, { as: 'layanan', foreignKey: 'layanan_id' });
    Pesanan.belongsTo(db.Alamat, { as: 'alamat', foreignKey: 'alamat_id' });
    Pesanan.hasMany(db.Jadwal, { as: 'jadwal', foreignKey: 'pesanan_id' });
    Pesanan.hasMany(db.LogStatus, { as: 'log_status', foreignKey: 'pesanan_id' });
  };

  return Pesanan;
};
