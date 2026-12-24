const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const docsRoutes = require('./routes/docsRoutes');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const layananRoutes = require('./routes/layananRoutes');
const alamatRoutes = require('./routes/alamatRoutes');
const pesananRoutes = require('./routes/pesananRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');
const penggunaRoutes = require('./routes/penggunaRoutes');
const { cekGateway } = require('./middleware/gateway');
const { batasRequest } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Supaya IP asli pengguna terbaca saat server berada di belakang Nginx
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

// Dipasang sebelum helmet, karena helmet memblokir skrip dari CDN
app.use(docsRoutes);

app.use(helmet());
app.use(cors());
app.use('/api/health', healthRoutes);
app.use('/api', cekGateway, batasRequest);
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'Laundry Kilat API berjalan', data: { dokumentasi: '/api-docs' } }));

app.use('/api/auth', authRoutes);
app.use('/api/layanan', layananRoutes);
app.use('/api/alamat', alamatRoutes);
app.use('/api/pesanan', pesananRoutes);
app.use('/api/jadwal', jadwalRoutes);
app.use('/api/pengguna', penggunaRoutes);

// Harus paling bawah: menangani request yang tidak cocok dan error yang lolos
app.use(notFound);
app.use(errorHandler);

module.exports = app;
