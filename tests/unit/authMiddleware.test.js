const jwt = require('jsonwebtoken');
const { verifyToken, authorizeRoles } = require('../../src/middleware/auth');

const buatRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const jalankan = (token) => {
  const req = { headers: token ? { authorization: `Bearer ${token}` } : {} };
  const res = buatRes();
  const next = jest.fn();
  verifyToken(req, res, next);
  return { req, res, next };
};

describe('verifyToken', () => {
  test('meneruskan request jika token benar', () => {
    const token = jwt.sign({ id: 7, role: 'admin' }, process.env.JWT_ACCESS_SECRET);
    const { req, next } = jalankan(token);
    expect(next).toHaveBeenCalled();
    expect(req.user).toMatchObject({ id: 7, role: 'admin' });
  });

  test('menolak request tanpa token', () => {
    const { res, next } = jalankan();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('menolak token yang kedaluwarsa', () => {
    const token = jwt.sign({ id: 7 }, process.env.JWT_ACCESS_SECRET, { expiresIn: -1 });
    expect(jalankan(token).res.status).toHaveBeenCalledWith(401);
  });

  test('menolak token yang dibuat dengan secret lain', () => {
    const token = jwt.sign({ id: 7, role: 'admin' }, 'secret-palsu');
    expect(jalankan(token).res.status).toHaveBeenCalledWith(401);
  });
});

describe('authorizeRoles', () => {
  test('meneruskan role yang diizinkan dan menolak yang lain dengan 403', () => {
    const cek = authorizeRoles('admin');
    const next = jest.fn();
    cek({ user: { role: 'admin' } }, buatRes(), next);
    expect(next).toHaveBeenCalledTimes(1);

    const res = buatRes();
    cek({ user: { role: 'kurir' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
