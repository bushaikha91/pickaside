import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'app.khizanati', appName: 'خزانتي', webDir: 'dist',
  plugins: { CapacitorHttp: { enabled: true } }, // يتجاوز CORS عند جلب صور المنتجات
  ios: { contentInset: 'always' }
};
export default config;
