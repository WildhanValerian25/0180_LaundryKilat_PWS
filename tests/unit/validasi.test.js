const {
  teksTerisi,
  idValid,
  wajibEmail,
  wajibPassword,
  wajibPilihan,
} = require('../../src/utils/validasi');

describe('Validasi input', () => {
  test('teksTerisi menolak kosong, spasi, dan selain teks', () => {
    expect(teksTerisi('a', 'b')).toBe(true);
    expect(teksTerisi('a', '')).toBe(false);
    expect(teksTerisi('   ')).toBe(false);
    expect(teksTerisi(123)).toBe(false);
    expect(teksTerisi(undefined)).toBe(false);
  });

  test.each([1, '25', 2147483647])('idValid menerima %s', (id) => {
    expect(idValid(id)).toBe(true);
  });

  test.each([0, -1, 1.5, 'abc', 2147483648, undefined])('idValid menolak %s', (id) => {
    expect(idValid(id)).toBe(false);
  });

  test('wajibEmail merapikan huruf besar dan spasi', () => {
    expect(wajibEmail(' Admin@Kilat.com ')).toBe('admin@kilat.com');
  });

  test('wajibEmail menolak format yang salah dengan status 400', () => {
    expect(() => wajibEmail('bukan-email')).toThrow(expect.objectContaining({ status: 400 }));
  });

  test('wajibPassword minimal 6 karakter', () => {
    expect(wajibPassword('123456')).toBe('123456');
    expect(() => wajibPassword('12345')).toThrow('Password minimal 6 karakter');
  });

  test('wajibPilihan menyebutkan pilihan yang benar', () => {
    expect(() => wajibPilihan('x', ['a', 'b'], 'Jenis')).toThrow('Jenis harus salah satu dari: a, b');
  });
});
