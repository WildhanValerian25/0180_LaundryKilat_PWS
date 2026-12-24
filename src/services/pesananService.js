const { sequelize } = require('../models');
const pesananRepository = require('../repositories/pesananRepository');
const logStatusRepository = require('../repositories/logStatusRepository');
const jadwalRepository = require('../repositories/jadwalRepository');
const layananRepository = require('../repositories/layananRepository');
const alamatRepository = require('../repositories/alamatRepository');
const { httpError } = require('../utils/httpError');
const { STATUS_VALID, bolehUbah } = require('../utils/statusPesanan');
const { wajibId, wajibPilihan } = require('../utils/validasi');

const TIDAK_ADA = 'Pesanan tidak ditemukan';
const SATU_JAM = 60 * 60 * 1000;

// Pelanggan hanya boleh melihat pesanannya, kurir hanya pesanan yang ditugaskan kepadanya
const ambilSesuaiRole = async (id, user) => {
  const pesanan = await pesananRepository.ambilDetail(id);
  if (!pesanan) throw httpError(404, TIDAK_ADA);
  if (user.role === 'pelanggan' && pesanan.pelanggan_id !== user.id) throw httpError(404, TIDAK_ADA);
  if (user.role === 'kurir') {
    const tugas = await pesananRepository.idTugasKurir(user.id);
    if (!tugas.includes(pesanan.id)) throw httpError(404, TIDAK_ADA);
  }
  return pesanan;
};

const pastikanLayanan = async (id) => {
  if (!(await layananRepository.ambilById(id))) throw httpError(404, 'Layanan tidak ditemukan');
};

const pastikanAlamat = async (id, userId) => {
  if (!(await alamatRepository.ambilMilikUser(id, userId))) throw httpError(404, 'Alamat tidak ditemukan');
};

// Ubah status sesuai alur lalu catat ke log, selalu dijalankan di dalam transaksi
const pindahStatus = async (pesanan, statusBaru, userId, keterangan, transaction) => {
  if (!bolehUbah(pesanan.status, statusBaru)) {
    throw httpError(400, `Status tidak bisa diubah dari ${pesanan.status} ke ${statusBaru}`);
  }
  const perubahan = { status: statusBaru };
  // Estimasi selesai = waktu cucian dijemput + durasi layanan (FR-PSN-07)
  if (statusBaru === 'dijemput') {
    const layanan = await layananRepository.ambilById(pesanan.layanan_id);
    perubahan.estimasi_selesai = new Date(Date.now() + layanan.durasi_jam * SATU_JAM);
  }
  await pesananRepository.ubah(pesanan, perubahan, transaction);
  await logStatusRepository.tambah(
    { pesanan_id: pesanan.id, status: statusBaru, keterangan: keterangan || null, diubah_oleh: userId },
    transaction
  );
};
exports.pindahStatus = pindahStatus;

exports.daftar = async ({ search = '', status }, user) => {
  if (status) wajibPilihan(status, STATUS_VALID, 'Status');
  const filter = { search, status };
  if (user.role === 'pelanggan') filter.pelangganId = user.id;
  if (user.role === 'kurir') filter.ids = await pesananRepository.idTugasKurir(user.id);
  return pesananRepository.cari(filter);
};

exports.detail = async (id, user) => {
  const pesanan = await ambilSesuaiRole(id, user);
  const log = await logStatusRepository.cariByPesanan(id);
  const jadwal = await jadwalRepository.cariByPesanan(id);
  return { ...pesanan, log_status: log, jadwal };
};

exports.riwayat = async (id, user) => {
  await ambilSesuaiRole(id, user);
  return logStatusRepository.cariByPesanan(id);
};

exports.tambah = async ({ layanan_id, alamat_id, catatan }, user) => {
  if (!layanan_id || !alamat_id) throw httpError(400, 'Layanan dan alamat wajib dipilih');
  const layananId = wajibId(layanan_id, 'Layanan');
  const alamatId = wajibId(alamat_id, 'Alamat');
  await pastikanLayanan(layananId);
  await pastikanAlamat(alamatId, user.id);

  // Pesanan dan log pertamanya harus tersimpan bersama, atau batal bersama
  return sequelize.transaction(async (t) => {
    const pesanan = await pesananRepository.tambah(
      { pelanggan_id: user.id, layanan_id: layananId, alamat_id: alamatId, catatan: catatan || null },
      t
    );
    await logStatusRepository.tambah(
      { pesanan_id: pesanan.id, status: pesanan.status, keterangan: 'Pesanan dibuat', diubah_oleh: user.id },
      t
    );
    return {
      id: pesanan.id,
      layanan_id: layananId,
      alamat_id: alamatId,
      status: pesanan.status,
      catatan: pesanan.catatan,
    };
  });
};

// Pelanggan mengubah isi pesanan selama belum dijemput
exports.ubahOlehPelanggan = async (id, body, user) => {
  const lama = await ambilSesuaiRole(id, user);
  const data = {
    layanan_id: wajibId(body.layanan_id || lama.layanan_id, 'Layanan'),
    alamat_id: wajibId(body.alamat_id || lama.alamat_id, 'Alamat'),
    catatan: (body.catatan !== undefined ? body.catatan : lama.catatan) || null,
  };
  await pastikanLayanan(data.layanan_id);
  await pastikanAlamat(data.alamat_id, user.id);

  return sequelize.transaction(async (t) => {
    const pesanan = await pesananRepository.ambilUntukDiubah(id, t);
    if (pesanan.status !== 'menunggu_jemput') {
      throw httpError(400, 'Pesanan hanya bisa diubah sebelum dijemput kurir');
    }
    await pesananRepository.ubah(pesanan, data, t);
    return { id: pesanan.id, ...data };
  });
};

// Admin mengisi berat, lalu total harga dihitung otomatis
exports.isiBerat = async (id, body, user) => {
  const detail = await ambilSesuaiRole(id, user);
  const berat = Number(body.berat_kg);
  if (!(berat > 0)) throw httpError(400, 'Berat cucian harus lebih dari 0 kg');

  return sequelize.transaction(async (t) => {
    const pesanan = await pesananRepository.ambilUntukDiubah(id, t);
    if (!['dijemput', 'dicuci'].includes(pesanan.status)) {
      throw httpError(400, 'Berat hanya bisa diisi setelah cucian dijemput');
    }
    const data = { berat_kg: berat, total_harga: berat * detail.harga_per_kg };
    await pesananRepository.ubah(pesanan, data, t);
    return { id: pesanan.id, ...data };
  });
};

exports.ubahStatus = async (id, { status, keterangan }, user) => {
  wajibPilihan(status, STATUS_VALID, 'Status');
  return sequelize.transaction(async (t) => {
    const pesanan = await pesananRepository.ambilUntukDiubah(id, t);
    if (!pesanan) throw httpError(404, TIDAK_ADA);
    if (status === 'dicuci' && !pesanan.berat_kg) throw httpError(400, 'Isi berat cucian terlebih dahulu');
    await pindahStatus(pesanan, status, user.id, keterangan, t);
    return { id: pesanan.id, status };
  });
};

exports.batal = async (id, { keterangan }, user) =>
  sequelize.transaction(async (t) => {
    const pesanan = await pesananRepository.ambilUntukDiubah(id, t);
    if (!pesanan || pesanan.pelanggan_id !== user.id) throw httpError(404, TIDAK_ADA);
    await pindahStatus(pesanan, 'dibatalkan', user.id, keterangan || 'Dibatalkan pelanggan', t);
    return { id: pesanan.id, status: 'dibatalkan' };
  });

// Hanya pesanan yang dibatalkan yang boleh dihapus (FR-PSN-04)
exports.hapus = async (id, user) => {
  const pesanan = await ambilSesuaiRole(id, user);
  if (pesanan.status !== 'dibatalkan') {
    throw httpError(409, 'Hanya pesanan yang dibatalkan yang bisa dihapus');
  }
  await pesananRepository.hapus(id);
};
