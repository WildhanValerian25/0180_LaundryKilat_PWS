module.exports = (sequelize, DataTypes) => {
  const Jadwal = sequelize.define(
    'Jadwal',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      pesanan_id: { type: DataTypes.INTEGER, allowNull: false },
      kurir_id: { type: DataTypes.INTEGER, allowNull: false },
      jenis: { type: DataTypes.ENUM('jemput', 'antar'), allowNull: false },
      waktu_jadwal: { type: DataTypes.DATE, allowNull: false },
      status: {
        type: DataTypes.ENUM('dijadwalkan', 'berjalan', 'selesai'),
        allowNull: false,
        defaultValue: 'dijadwalkan',
      },
      foto_bukti: { type: DataTypes.STRING(255) },
    },
    { tableName: 'jadwal_antar_jemput', timestamps: false }
  );

  Jadwal.associate = (db) => {
    Jadwal.belongsTo(db.Pesanan, { as: 'pesanan', foreignKey: 'pesanan_id' });
    Jadwal.belongsTo(db.User, { as: 'kurir', foreignKey: 'kurir_id' });
  };

  return Jadwal;
};
