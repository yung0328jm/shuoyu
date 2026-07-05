# 爍宇企業管理系統 — Android APK 打包指南

本專案使用 **Capacitor** 將 Vercel 上的網頁包裝成 Android App（WebView 載入正式網站）。

## 前置需求

1. **Node.js**（已安裝）
2. **JDK 17**（已安裝 Microsoft OpenJDK 17 即可）
3. **Android SDK**（Android Studio 安裝後位於 `%LOCALAPPDATA%\Android\Sdk`）

## 一鍵打包（Debug APK，可安裝測試）

```powershell
cd "c:\Users\user\Desktop\APP製作\爍宇"
npm run cap:sync
npm run android:build
```

成功後 APK 位置：

```
android\app\build\outputs\apk\debug\app-debug.apk
```

複製到手機安裝即可（需允許「未知來源」）。

## 常用指令

| 指令 | 說明 |
|------|------|
| `npm run cap:sync` | 同步設定至 Android 專案 |
| `npm run android:build` | 建置 Debug APK |
| `npm run android:release` | 建置 Release APK（需簽章） |
| `npm run android:open` | 用 Android Studio 開啟專案 |

## 正式版 Release APK（上架 Play Store 前）

1. 產生簽章金鑰（只需一次）：

```powershell
keytool -genkey -v -keystore shuoyu-release.keystore -alias shuoyu -keyalg RSA -keysize 2048 -validity 10000
```

2. 在 `android/gradle.properties` 加入：

```properties
SHUOYU_STORE_FILE=../shuoyu-release.keystore
SHUOYU_STORE_PASSWORD=你的密碼
SHUOYU_KEY_ALIAS=shuoyu
SHUOYU_KEY_PASSWORD=你的密碼
```

3. 設定 `android/app/build.gradle` 的 signingConfigs（可請開發協助）
4. 執行 `npm run android:release`

## 注意事項

- App 載入網址：`https://shuoyu-seven.vercel.app`（可在 `capacitor.config.ts` 修改）
- 需網路連線才能使用（資料存在 Supabase）
- QR 掃描需相機權限，首次使用請允許
- 專案路徑含中文時，已在 `gradle.properties` 設定 `android.overridePathCheck=true`
- 更新網頁後 **不需重打包 APK**（WebView 直接載入最新網站）；僅改 App 名稱、圖示、網址時才需重打包

## 修改 App 名稱 / 圖示

- 名稱：`android/app/src/main/res/values/strings.xml`
- 圖示：替換 `android/app/src/main/res/mipmap-*` 下的 `ic_launcher.png`
