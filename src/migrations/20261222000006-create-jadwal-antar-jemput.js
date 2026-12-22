module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('jadwal_antar_jemput', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      pesanan_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'pesanan', key: 'id' },
        onDelete: 'CASCADE',
      },
      kurir_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      jenis: {
        type: Sequelize.ENUM('jemput', 'antar'),
        allowNull: false,
      },
      waktu_jadwal: { type: Sequelize.DATE, allowNull: false },
      status: {
        type: Sequelize.ENUM('dijadwalkan', 'berjalan', 'selesai'),
        allowNull: false,
        defaultValue: 'dijadwalkan',
      },
      foto_bukti: { type: Sequelize.STRING(255) },
    });
    await queryInterface.addIndex('jadwal_antar_jemput', ['kurir_id']);
    // Satu pesanan hanya boleh punya satu jadwal jemput dan satu jadwal antar
    await queryInterface.addConstraint('jadwal_antar_jemput', {
      fields: ['pesanan_id', 'jenis'],
      type: 'unique',
      name: 'jadwal_pesanan_jenis_unik',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('jadwal_antar_jemput');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_jadwal_antar_jemput_jenis"');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_jadwal_antar_jemput_status"');
  },
};
