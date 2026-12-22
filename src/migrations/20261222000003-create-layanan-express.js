module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('layanan_express', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      nama_layanan: { type: Sequelize.STRING(100), allowNull: false },
      durasi_jam: { type: Sequelize.INTEGER, allowNull: false },
      harga_per_kg: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      deskripsi: { type: Sequelize.TEXT },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('layanan_express');
  },
};
