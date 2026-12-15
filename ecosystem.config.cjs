try {
  require("dotenv").config({ path: ".env" });
} catch {
  // optional at bootstrap
}

const root = __dirname;

module.exports = {
  apps: [
    {
      name: "skaymax-web",
      cwd: root,
      script: "scripts/start-production-web.mjs",
      interpreter: "node",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 10,
      min_uptime: "15s",
      exp_backoff_restart_delay: 2000,
      restart_delay: 3000,
      kill_timeout: 10_000,
      max_memory_restart: "650M",
      // Always applied (not only with --env production)
      env: {
        NODE_ENV: "production",
        PORT: "3010",
        SKAYMAX_HOST: "127.0.0.1",
        TZ: "Asia/Dhaka",
      },
      env_production: {
        NODE_ENV: "production",
        PORT: "3010",
        SKAYMAX_HOST: "127.0.0.1",
        TZ: "Asia/Dhaka",
      },
      out_file: "./logs/skaymax-web.out.log",
      error_file: "./logs/skaymax-web.err.log",
      merge_logs: true,
      time: true,
    },
    {
      name: "skaymax-worker",
      cwd: root,
      script: "node_modules/.bin/tsx",
      args: ["worker/index.ts"],
      interpreter: "node",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 20,
      min_uptime: "10s",
      exp_backoff_restart_delay: 1000,
      restart_delay: 2000,
      max_memory_restart: "300M",
      env: {
        NODE_ENV: "production",
        TZ: "Asia/Dhaka",
      },
      env_production: {
        NODE_ENV: "production",
        TZ: "Asia/Dhaka",
      },
      out_file: "./logs/skaymax-worker.out.log",
      error_file: "./logs/skaymax-worker.err.log",
      merge_logs: true,
      time: true,
    },
  ],
};
