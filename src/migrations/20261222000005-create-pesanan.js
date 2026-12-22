module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('pesanan', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      pelanggan_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      layanan_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'layanan_express', key: 'id' },
        onDelete: 'RESTRICT',
      },
      alamat_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'alamat', key: 'id' },
        onDelete: 'RESTRICT',
      },
      berat_kg: { type: Sequelize.DECIMAL(5, 2) },
      total_harga: { type: Sequelize.DECIMAL(10, 2) },
      status: {
        type: Sequelize.ENUM(
          'menunggu_jemput',
          'dijemput',
          'dicuci',
          'siap_antar',
          'diantar',
          'selesai',
          'dibatalkan'
        ),
        allowNull: false,
        defaultValue: 'menunggu_jemput',
      },
      estimasi_selesai: { type: Sequelize.DATE },
      catatan: { type: Sequelize.STRING(255) },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('pesanan', ['pelanggan_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('pesanan');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_pesanan_status"');
  },
};
