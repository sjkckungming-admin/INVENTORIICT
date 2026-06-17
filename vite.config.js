import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // 调高文件大小的警告阈值到 1500 KB，消除部署时的黄色警告
    chunkSizeWarningLimit: 1500, 
    rollupOptions: {
      output: {
        // 进一步优化：将依赖包 (node_modules) 拆分成独立的块，加快网页加载速度
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        }
      }
    }
  }
})
