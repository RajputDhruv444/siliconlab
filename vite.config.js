export default {
  server: {
    host: "127.0.0.1",
    cors: false,
    proxy: { "/api": "http://127.0.0.1:8765" },
  },
  build: { chunkSizeWarningLimit: 3000 },
};
