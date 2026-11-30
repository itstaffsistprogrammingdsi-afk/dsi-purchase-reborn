import type { CapacitorConfig } from '@capacitor/cli'

const serverUrl = process.env.CAPACITOR_SERVER_URL ?? 'https://purchase.dermasembilan.co.id'
const serverHost = new URL(serverUrl).hostname

const config: CapacitorConfig = {
  appId: 'id.co.dermasembilan.purchase',
  appName: 'DSI Purchase',
  webDir: 'www',
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith('http://'),
    androidScheme: 'https',
    allowNavigation: [serverHost],
    errorPath: 'error.html',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#533455',
  },
}

export default config
