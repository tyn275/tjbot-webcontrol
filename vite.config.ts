import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dotenv from 'dotenv'

dotenv.config()

const requiredEnvVars = [
  'MQTT_HOST',
  'MQTT_PORT',
  'MQTT_PATH',
  'HLS_BASE_URL',
  'DEFAULT_BOT_ID',
] as const

const missingVars = requiredEnvVars.filter((key) => !process.env[key]?.trim())

if (missingVars.length > 0) {
  const list = missingVars.join(', ')
  throw new Error(
    `[LỖI MÔI TRƯỜNG] Thiếu biến môi trường bắt buộc: ${list}\n` +
      '- Nội bộ: Khai báo trong file .env\n' +
      '- CI: Cấu hình trong GitHub Repo Settings -> Secrets and variables -> Actions'
  )
}

const basePath = process.env.BASE_PATH || '/'

const portText = process.env.MQTT_PORT?.trim() ?? ''
const mqttPort = Number(portText)
if (!/^\d+$/.test(portText) || mqttPort < 1 || mqttPort > 65535) {
  throw new Error('MQTT_PORT phải là số nguyên từ 1 đến 65535')
}

const hlsBaseUrl = process.env.HLS_BASE_URL?.trim() ?? ''
const hlsUrl = URL.parse(hlsBaseUrl)
if (!hlsUrl || !/^https?:\/\//i.test(hlsBaseUrl) || !hlsUrl.hostname) {
  throw new Error('HLS_BASE_URL phải là URL HTTP hoặc HTTPS có tên máy chủ')
}

export default defineConfig({
  base: basePath,
  plugins: [react()],
  define: {
    __APP_ENV__: JSON.stringify({
      MQTT_HOST: process.env.MQTT_HOST?.trim(),
      MQTT_PORT: mqttPort,
      MQTT_PATH: process.env.MQTT_PATH?.trim(),
      MQTT_PASSWORD: process.env.MQTT_PASSWORD || '',
      HLS_BASE_URL: hlsBaseUrl,
      RTSP_BASE_URL: process.env.RTSP_BASE_URL?.trim() || `rtsp://${hlsUrl.hostname}:8554`,
      DEFAULT_BOT_ID: process.env.DEFAULT_BOT_ID?.trim(),
      BASE_PATH: basePath,
    }),
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Tắt cảnh báo cú pháp cũ từ thư viện Bootstrap khi biên dịch Sass
        silenceDeprecations: [
          'legacy-js-api',
          'import',
          'global-builtin',
          'color-functions',
          'if-function',
        ],
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-i18next', 'i18next'],
          mqtt: ['mqtt'],
          hls: ['hls.js'],
          mediapipe: ['@mediapipe/tasks-vision'],
        },
      },
    },
  },
})
