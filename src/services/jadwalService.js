const { sequelize } = require('../models');
const jadwalRepository = require('../repositories/jadwalRepository');
const pesananRepository = require('../repositories/pesananRepository');
const userRepository = require('../repositories/userRepository');
const pesananService = require('./pesananService');
const { httpError } = require('../utils/httpError');
const { wajibId, wajibPilihan } = require('../utils/validasi');

const JENIS_VALID = ['jemput', 'antar'];
const STATUS_JADWAL = ['dijadwalkan', 'berjalan', 'selesai'];

// Alur status jadwal kurir
const ALUR_JADWAL = { dijadwalkan: 'berjalan', berjalan: 'selesai' };

// Status pesanan yang harus dipenuhi sebelum jadwal boleh dibuat
const STATUS_SYARAT = { jemput: 'menunggu_jemput', antar: 'siap_antar' };

// Status pesanan yang ikut berubah saat kurir mengubah status jadwal
const STATUS_PESANAN_IKUT = {
  jemput: { selesai: 'dijemput' },
  antar: { berjalan: 'diantar', selesai: 'selesai' },
};

const TIDAK_ADA = 'Jadwal tidak ditemukan';

const ambilSesuaiRole = async (id, user) => {
  const jadwal = await jadwalRepository.ambilDetail(id);
  if (!jadwal) throw httpError(404, TIDAK_ADA);
  if (user.role === 'kurir' && jadwal.kurir_id !== user.id) throw httpError(404, TIDAK_ADA);
  return jadwal;
};

const pastikanKurir = async (id) => {
  if (!(await userRepository.ambilKurir(id))) throw httpError(404, 'Kurir tidak ditemukan');
};

// Waktu tanpa zona dianggap WIB, supaya hasilnya sama walaupun server memakai zona UTC
const parseWaktu = (waktu) => {
  let teks = typeof waktu === 'string' ? waktu.trim().replace(' ', 'T') : '';
  if (teks && !/(Z|[+-]\d{2}:?\d{2})$/i.test(teks)) teks += '+07:00';
  const tanggal = new Date(teks);
  if (!teks || Number.isNaN(tanggal.getTime())) {
    throw httpError(400, 'Waktu jadwal tidak valid (contoh: 2026-12-22 14:00)');
  }
  return tanggal;
};
exports.parseWaktu = parseWaktu;

// Ubah tanggal YYYY-MM-DD menjadi rentang satu hari penuh dalam WIB (FR-JDW-05)
const rentangHari = (tanggal) => {
  const awal = new Date(`${tanggal}T00:00:00+07:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || Number.isNaN(awal.getTime())) {
    throw httpError(400, 'Tanggal harus berformat YYYY-MM-DD');
  }
  return { awal, akhir: new Date(awal.getTime() + 24 * 60 * 60 * 1000) };
};

exports.daftar = ({ search = '', status, jenis, tanggal }, user) => {
  if (status) wajibPilihan(status, STATUS_JADWAL, 'Status');
  if (jenis) wajibPilihan(jenis, JENIS_VALID, 'Jenis');
  const kurirId = user.role === 'kurir' ? user.id : undefined;
  const rentang = tanggal ? rentangHari(tanggal) : undefined;
  return jadwalRepository.cari({ search, status, jenis, kurirId, rentang });
};

exports.detail = ambilSesuaiRole;

exports.tambah = async ({ pesanan_id, kurir_id, jenis, waktu_jadwal }) => {
  if (!pesanan_id || !kurir_id || !jenis) throw httpError(400, 'Pesanan, kurir, dan jenis wajib diisi');
  const pesananId = wajibId(pesanan_id, 'Pesanan');
  const kurirId = wajibId(kurir_id, 'Kurir');
  wajibPilihan(jenis, JENIS_VALID, 'Jenis');
  const waktu = parseWaktu(waktu_jadwal);
  await pastikanKurir(kurirId);

  const pesanan = await pesananRepository.ambilDetail(pesananId);
  if (!pesanan) throw httpError(404, 'Pesanan tidak ditemukan');
  if (pesanan.status !== STATUS_SYARAT[jenis]) {
    throw httpError(400, `Jadwal ${jenis} hanya untuk pesanan berstatus ${STATUS_SYARAT[jenis]}`);
  }
  if (await jadwalRepository.ambilByJenis(pesananId, jenis)) {
    throw httpError(409, `Pesanan ini sudah punya jadwal ${jenis}`);
  }

  const jadwal = await jadwalRepository.tambah({
    pesanan_id: pesananId,
    kurir_id: kurirId,
    jenis,
    waktu_jadwal: waktu,
  });
  return {
    id: jadwal.id,
    pesanan_id: pesananId,
    kurir_id: kurirId,
    jenis,
    waktu_jadwal: waktu,
    status: jadwal.status,
  };
};

exports.ubah = async (id, body, user) => {
  const jadwal = await ambilSesuaiRole(id, user);
  if (jadwal.status !== 'dijadwalkan') throw httpError(400, 'Jadwal yang sudah berjalan tidak bisa diubah');
  const data = {
    kurir_id: wajibId(body.kurir_id || jadwal.kurir_id, 'Kurir'),
    waktu_jadwal: body.waktu_jadwal ? parseWaktu(body.waktu_jadwal) : jadwal.waktu_jadwal,
  };
  await pastikanKurir(data.kurir_id);
  await jadwalRepository.ubahById(id, data);
  return { id: jadwal.id, ...data };
};

// Status jadwal, status pesanan, dan log berubah dalam satu transaksi
exports.ubahStatus = async (id, { status, foto_bukti }, user) => {
  const detail = await ambilSesuaiRole(id, user);
  return sequelize.transaction(async (t) => {
    const jadwal = await jadwalRepository.ambilUntukDiubah(id, t);
    if (ALUR_JADWAL[jadwal.status] !== status) {
      throw httpError(400, `Status jadwal tidak bisa diubah dari ${jadwal.status} ke ${status}`);
    }
    await jadwalRepository.ubah(jadwal, { status, foto_bukti: foto_bukti || jadwal.foto_bukti }, t);

    const statusBaru = STATUS_PESANAN_IKUT[jadwal.jenis][status];
    if (statusBaru) {
      const pesanan = await pesananRepository.ambilUntukDiubah(jadwal.pesanan_id, t);
      const keterangan = `Kurir ${detail.nama_kurir}: ${jadwal.jenis} ${status}`;
      await pesananService.pindahStatus(pesanan, statusBaru, user.id, keterangan, t);
    }
    return { id: jadwal.id, status, status_pesanan: statusBaru || detail.status_pesanan };
  });
};

exports.hapus = async (id, user) => {
  const jadwal = await ambilSesuaiRole(id, user);
  if (jadwal.status !== 'dijadwalkan') throw httpError(409, 'Jadwal yang sudah berjalan tidak bisa dihapus');
  await jadwalRepository.hapus(id);
};
