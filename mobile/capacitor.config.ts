import type { CapacitorConfig } from '@capacitor/cli';

// The apps carry the temple's pages, 3D world and pictures inside them; only live things (visitors, wishes, family,
// synced progress) come from the shared server, whose address is set in scripts/build-www.mjs.
const config: CapacitorConfig = {
  appId: 'com.the034.temple',
  appName: 'Lingshan Temple',
  webDir: 'www',
  backgroundColor: '#1f2a26',
  loggingBehavior: 'debug',
  zoomEnabled: false,
  android: { minWebViewVersion: 111, allowMixedContent: false },
  ios: { contentInset: 'never', scrollEnabled: false, preferredContentMode: 'mobile' },
  plugins: { SystemBars: { insetsHandling: 'css', style: 'DARK', hidden: true }, LocalNotifications: { iconColor: '#7A4FA3' } },
};
export default config;
