try {
  // Ensure production secrets from .env are visible to Next/worker under PM2.
  require("dotenv").config({ path: ".env" });
} catch {
  // dotenv is a dependency; ignore if somehow unavailable at bootstrap.
}

module.exports = {
  apps: [
    {
      name: "skaymax-web",
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3010",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      // Stop infinite crash storms (was 1119+ restarts / 100% CPU / no :3010 bind)
      max_restarts: 15,
      min_uptime: "10s",
      exp_backoff_restart_delay: 1000,
      restart_delay: 2000,
      kill_timeout: 8_000,
      max_memory_restart: "650M",
      env_production: {
        NODE_ENV: "production",
        PORT: "3010",
        HOSTNAME: "127.0.0.1",
        TZ: "Asia/Dhaka",
      },
      out_file: "./logs/skaymax-web.out.log",
      error_file: "./logs/skaymax-web.err.log",
      merge_logs: true,
    },
    {
      name: "skaymax-worker",
      script: "node_modules/.bin/tsx",
      args: "worker/index.ts",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 20,
      min_uptime: "10s",
      exp_backoff_restart_delay: 1000,
      restart_delay: 2000,
      max_memory_restart: "300M",
      env_production: {
        NODE_ENV: "production",
        TZ: "Asia/Dhaka",
      },
      out_file: "./logs/skaymax-worker.out.log",
      error_file: "./logs/skaymax-worker.err.log",
      merge_logs: true,
    },
  ],
};
