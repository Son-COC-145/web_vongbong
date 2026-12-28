import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Thư viện nhận diện tay chỉ được gọi khi bấm "Bật camera"; không khai báo trước thì lần bấm đầu
  // dev server mới chuẩn bị nó rồi tự tải lại trang giữa chừng.
  optimizeDeps: { include: ['@mediapipe/tasks-vision'] },
})
