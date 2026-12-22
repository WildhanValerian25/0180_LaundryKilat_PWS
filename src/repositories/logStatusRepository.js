const { LogStatus, User } = require('../models');

exports.tambah = (data, transaction) => LogStatus.create(data, { transaction });

exports.cariByPesanan = async (pesananId) => {
  const rows = await LogStatus.findAll({
    where: { pesanan_id: pesananId },
    include: [{ model: User, as: 'pengubah', attributes: ['nama'] }],
    order: [['created_at', 'ASC'], ['id', 'ASC']],
  });
  return rows.map((row) => {
    const { pengubah, ...data } = row.toJSON();
    return { ...data, nama_pengubah: pengubah.nama };
  });
};
