// Konfigurasi PM2: menjaga API tetap hidup dan menyala lagi setelah error atau server restart
module.exports = {
  apps: [
    {
      name: 'laundry-kilat-api',
      script: 'src/server.js',
      instances: 1, // hitungan rate limiting ada di memori, jadi cukup satu proses
      max_memory_restart: '300M',
      restart_delay: 3000,
      time: true,
      env: { NODE_ENV: 'production' },
    },
  ],
};
