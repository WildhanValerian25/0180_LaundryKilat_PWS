// Repository diganti tiruan (mock), jadi test ini tidak membutuhkan database
jest.mock('../../src/repositories/userRepository');
jest.mock('../../src/repositories/refreshTokenRepository');

const bcrypt = require('bcryptjs');
const userRepository = require('../../src/repositories/userRepository');
const refreshTokenRepository = require('../../src/repositories/refreshTokenRepository');
const authService = require('../../src/services/authService');

beforeEach(() => jest.resetAllMocks());

describe('authService.register', () => {
  test('menyimpan password dalam bentuk hash dan role selalu pelanggan', async () => {
    userRepository.ambilByEmail.mockResolvedValue(null);
    userRepository.tambah.mockImplementation(async (data) => ({ id: 1, ...data }));

    const hasil = await authService.register({
      nama: 'Budi',
      email: 'Budi@Test.com',
      password: 'rahasia1',
      role: 'admin',
    });

    const tersimpan = userRepository.tambah.mock.calls[0][0];
    expect(tersimpan.password).not.toBe('rahasia1');
    expect(await bcrypt.compare('rahasia1', tersimpan.password)).toBe(true);
    expect(tersimpan.role).toBe('pelanggan');
    expect(hasil).toEqual({ id: 1, nama: 'Budi', email: 'budi@test.com', role: 'pelanggan' });
  });

  test('menolak email yang sudah terdaftar', async () => {
    userRepository.ambilByEmail.mockResolvedValue({ id: 1 });
    await expect(
      authService.register({ nama: 'Budi', email: 'budi@test.com', password: 'rahasia1' })
    ).rejects.toMatchObject({ status: 409 });
    expect(userRepository.tambah).not.toHaveBeenCalled();
  });
});

describe('authService.login', () => {
  test('email salah dan password salah memberi pesan yang sama', async () => {
    userRepository.ambilByEmail.mockResolvedValueOnce(null);
    const emailSalah = await authService.login({ email: 'x@test.com', password: 'rahasia1' }).catch((e) => e);

    userRepository.ambilByEmail.mockResolvedValueOnce({ id: 1, password: await bcrypt.hash('lain123', 4) });
    const passwordSalah = await authService.login({ email: 'a@test.com', password: 'rahasia1' }).catch((e) => e);

    expect(emailSalah.status).toBe(401);
    expect(passwordSalah.message).toBe(emailSalah.message);
    expect(refreshTokenRepository.simpan).not.toHaveBeenCalled();
  });
});
