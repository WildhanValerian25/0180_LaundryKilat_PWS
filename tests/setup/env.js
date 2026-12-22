// Nilai khusus test, dibaca sebelum .env sehingga tidak tertimpa
process.env.JWT_ACCESS_SECRET = 'rahasia-access-test';
process.env.JWT_REFRESH_SECRET = 'rahasia-refresh-test';
process.env.ACCESS_TOKEN_EXPIRES = '15m';
process.env.REFRESH_TOKEN_EXPIRES = '7d';
process.env.BATAS_REQUEST = '10000';
process.env.BATAS_LOGIN_GAGAL = '10000';
