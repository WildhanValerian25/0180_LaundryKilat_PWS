const { parseWaktu } = require('../../src/services/jadwalService');

describe('parseWaktu', () => {
  test('waktu tanpa zona dianggap WIB', () => {
    expect(parseWaktu('2026-12-22 14:00').toISOString()).toBe('2026-12-22T07:00:00.000Z');
  });

  test('waktu yang sudah punya zona tidak digeser', () => {
    expect(parseWaktu('2026-12-22T14:00:00Z').toISOString()).toBe('2026-12-22T14:00:00.000Z');
  });

  test.each(['besok', '', undefined, 123])('menolak %s', (waktu) => {
    expect(() => parseWaktu(waktu)).toThrow('Waktu jadwal tidak valid');
  });
});
