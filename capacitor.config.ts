import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Native wrapper configuration.
 *
 * `bun run native:sync` builds the web bundle with relative asset URLs and
 * copies it into the native projects. The WebView is served from
 * https://localhost so localStorage, the Web Audio API and the Screen Wake Lock
 * behave the way they do in the browser build.
 */
const config: CapacitorConfig = {
  appId: 'com.erdalbirinci.sokerisynth',
  appName: 'SokeriSynth',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: 'always',
  },
};

export default config;
