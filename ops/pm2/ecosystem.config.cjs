const path = require('node:path');

const releaseRoot = path.resolve(__dirname, '..', '..');
const backendRoot = path.join(releaseRoot, 'backend');
const envFile = process.env.METHOD_ENV_FILE || '/etc/method-attendance/backend.env';

module.exports = {
  apps: [
    {
      name: 'method-attendance-api',
      cwd: backendRoot,
      script: path.join(backendRoot, 'dist', 'server.js'),
      interpreter: process.execPath,
      node_args: [`--env-file=${envFile}`],
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '768M',
      kill_timeout: 15_000,
      listen_timeout: 10_000,
      exp_backoff_restart_delay: 200,
      time: true,
      merge_logs: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
