import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    host: '0.0.0.0', // 태블릿 및 모바일 기기 외부 접속 허용
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/cache': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
