const { ALUR_STATUS, bolehUbah } = require('../../src/utils/statusPesanan');

describe('Alur status pesanan', () => {
  test('mengizinkan perpindahan sesuai urutan', () => {
    expect(bolehUbah('menunggu_jemput', 'dijemput')).toBe(true);
    expect(bolehUbah('diantar', 'selesai')).toBe(true);
  });

  test('menolak status yang melompat atau mundur', () => {
    expect(bolehUbah('menunggu_jemput', 'selesai')).toBe(false);
    expect(bolehUbah('dicuci', 'dijemput')).toBe(false);
  });

  test('hanya bisa dibatalkan sebelum dijemput', () => {
    const bisaBatal = Object.keys(ALUR_STATUS).filter((status) => bolehUbah(status, 'dibatalkan'));
    expect(bisaBatal).toEqual(['menunggu_jemput']);
  });

  test('status yang tidak dikenal selalu ditolak', () => {
    expect(bolehUbah('ngawur', 'selesai')).toBe(false);
  });
});
