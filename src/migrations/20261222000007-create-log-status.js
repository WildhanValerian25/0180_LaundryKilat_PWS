module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('log_status', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      pesanan_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'pesanan', key: 'id' },
        onDelete: 'CASCADE',
      },
      status: { type: Sequelize.STRING(30), allowNull: false },
      keterangan: { type: Sequelize.STRING(255) },
      diubah_oleh: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('log_status', ['pesanan_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('log_status');
  },
};
