// Alur status pesanan yang diizinkan (status lama -> status berikutnya)
const ALUR_STATUS = {
  menunggu_jemput: ['dijemput', 'dibatalkan'],
  dijemput: ['dicuci'],
  dicuci: ['siap_antar'],
  siap_antar: ['diantar'],
  diantar: ['selesai'],
  selesai: [],
  dibatalkan: [],
};

const STATUS_VALID = Object.keys(ALUR_STATUS);

const bolehUbah = (lama, baru) => (ALUR_STATUS[lama] || []).includes(baru);

module.exports = { ALUR_STATUS, STATUS_VALID, bolehUbah };
