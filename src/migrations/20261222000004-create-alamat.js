module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('alamat', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      label: { type: Sequelize.STRING(50), allowNull: false },
      alamat_lengkap: { type: Sequelize.TEXT, allowNull: false },
      catatan: { type: Sequelize.STRING(255) },
    });
    await queryInterface.addIndex('alamat', ['user_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('alamat');
  },
};
