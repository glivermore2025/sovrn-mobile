// app.config.js
// Native Gradle builds evaluate this file before Expo's regular environment
// loader runs. Load project-root variables without relying on a dev dependency.
const fs = require('fs');
const path = require('path');
const localEnvPath = path.join(__dirname, '.env.local');
const defaultSupabaseUrl = 'https://lxyozudlxyclpelnavkn.supabase.co';

if (fs.existsSync(localEnvPath)) {
  for (const line of fs.readFileSync(localEnvPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;

    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const configuredSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
const supabaseUrl = /^https?:\/\//i.test(configuredSupabaseUrl)
  ? configuredSupabaseUrl
  : defaultSupabaseUrl;

module.exports = {
  name: 'sovrn-mobile',
  slug: 'sovrn-mobile',
  scheme: 'sovrnmobile',
  version: '1.0.0',
  orientation: 'portrait',
  sdkVersion: '53.0.0',
  platforms: ['ios', 'android', 'web'],
  backgroundColor: '#000000',
  primaryColor: '#000000',
  userInterfaceStyle: 'dark',

  splash: {
    backgroundColor: '#000000',
    image: './assets/splash.png',
    resizeMode: 'contain',
  },

  updates: {
    fallbackToCacheTimeout: 0,
  },

  assetBundlePatterns: ['**/*'],

  plugins: ['expo-router', 'expo-secure-store'],

  extra: {
    // these must be strings; empty string is fine if missing
    // NOTE: `router` was removed because the Expo CLI's CORS middleware
    // calls `new URL(extra.router.origin)`. If `router.origin` is set to a
    // non-URL string (for example, 'expo'), it throws `TypeError: Invalid URL`
    // during `expo start`. Reintroduce `router` only with a full URL value.
    supabaseUrl,
    supabaseAnonKey:
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.EXPO_PUBLIC_SUPABASE_KEY ||
      '',
    purchaseServerUrl: process.env.EXPO_PUBLIC_PURCHASE_SERVER_URL || '',
    siteUrl: process.env.EXPO_PUBLIC_SITE_URL || 'https://getsovrn.com',
  },

  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.sovrn.mobile',
    associatedDomains: ['applinks:getsovrn.com', 'applinks:www.getsovrn.com'],
  },

  android: {
    package: 'com.sovrn.mobile',
    permissions: [
      'android.permission.INTERNET',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.PACKAGE_USAGE_STATS',
    ],
    blockedPermissions: [
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.VIBRATE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    adaptiveIcon: {
      foregroundImage: './assets/icon.png',
      backgroundColor: '#000000',
    },
    intentFilters: [
      {
        action: 'VIEW',
        data: [
          { scheme: 'sovrnmobile' },
          { scheme: 'https', host: 'getsovrn.com' },
          { scheme: 'https', host: 'www.getsovrn.com' },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },

  web: {
    bundler: 'metro',
    output: 'static',
  },
};
