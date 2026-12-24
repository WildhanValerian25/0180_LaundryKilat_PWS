const openapi = require('../../src/docs/openapi');

const AWALAN = {
  healthRoutes: '/api/health',
  authRoutes: '/api/auth',
  layananRoutes: '/api/layanan',
  alamatRoutes: '/api/alamat',
  pesananRoutes: '/api/pesanan',
  jadwalRoutes: '/api/jadwal',
  penggunaRoutes: '/api/pengguna',
};

// Kumpulkan semua endpoint yang benar-benar terdaftar di Express
const endpointAsli = Object.entries(AWALAN).flatMap(([file, awalan]) =>
  require(`../../src/routes/${file}`)
    .stack.filter((layer) => layer.route)
    .flatMap(({ route }) =>
      Object.keys(route.methods).map((method) => {
        const path = (awalan + route.path).replace(/\/$/, '').replace(/:(\w+)/g, '{$1}');
        return `${method.toUpperCase()} ${path}`;
      })
    )
);

const endpointDokumentasi = Object.entries(openapi.paths).flatMap(([path, operasi]) =>
  Object.keys(operasi).map((method) => `${method.toUpperCase()} ${path}`)
);

test('semua endpoint terdokumentasi, dan tidak ada dokumentasi untuk endpoint yang tidak ada', () => {
  expect(endpointDokumentasi.sort()).toEqual(endpointAsli.sort());
});
