import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.shuoyu.enterprise",
  appName: "爍宇企業管理",
  webDir: "public",
  server: {
    url: "https://shuoyu-seven.vercel.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
