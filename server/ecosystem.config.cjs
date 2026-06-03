module.exports = {
  apps: [
    {
      name: "exposys-server",
      script: "./index.js",
      instances: "max", // Utilize all CPU cores
      exec_mode: "cluster", // Enable clustering
      watch: false,
      env: {
        NODE_ENV: "development",
      },
      env_production: {
        NODE_ENV: "production",
      },
      error_file: "logs/err.log",
      out_file: "logs/out.log",
      merge_logs: true,
      time: true
    }
  ]
};
