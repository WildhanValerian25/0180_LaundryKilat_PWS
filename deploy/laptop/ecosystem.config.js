// PM2 untuk server laptop: memakai .env.online, port 3100 supaya tidak bentrok dengan API PAM (3000)
const path = require('path');

module.exports = {
  apps: [
    {
      name: 'laundry-kilat-server',
      cwd: path.join(__dirname, '../..'),
      script: 'src/server.js',
      node_args: '--env-file=.env.online',
      exec_mode: 'fork',
      restart_delay: 3000,
      time: true,
      env: { NODE_ENV: 'production', PORT: 3100, TRUST_PROXY: 1 },
    },
  ],
};
