import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.knowledge.game',
  appName: '智识迷宫',
  webDir: 'packages/mobile/dist',
  bundledWebRuntime: false,
  server: {
    // 开发时可开启，连接本地 dev server
    // url: 'http://localhost:5174',
    // cleartext: true,
  },
  android: {
    backgroundColor: '#e0f2fe',
  },
  ios: {
    backgroundColor: '#e0f2fe',
  },
}

export default config
