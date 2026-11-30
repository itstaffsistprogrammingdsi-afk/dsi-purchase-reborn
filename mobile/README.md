# DSI Purchase — Android shell + AR measure

Folder ini adalah APK internal berbasis **Capacitor**. WebView memuat aplikasi web DSI Purchase dari VPS, dan modul native Kotlin/ARCore menyediakan pengukuran kamera.

## Arsitektur

- `capacitor.config.ts` — URL server, deep link, error page.
- `android/` — project Android.
- `android/app/src/main/java/id/co/dermasembilan/purchase/measure/` — plugin `DsiMeasure` dan `MeasureActivity` (ARCore + SceneView).
- `www/error.html` — layar error jaringan; dibuat otomatis oleh `scripts/write-error-page.mjs`.
- Web app tetap berada di repo utama; tidak ada UI yang ditulis ulang.

## Prasyarat

- Node.js 24
- **JDK 21** (JDK 25 belum didukung toolchain Gradle/AGP ini)
- Android SDK dengan platform 36 dan build-tools 36
- `ANDROID_HOME` mengarah ke SDK

Contoh:

```bash
export JAVA_HOME=/path/to/jdk-21
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH
```

`android/local.properties` berisi `sdk.dir=...` dan tidak boleh di-commit.

## Development di LAN

Jalankan web DSI Purchase di laptop/VPS lokal:

```bash
# repo utama
HOST=0.0.0.0 PORT=3333 npm run dev
```

Lalu build APK debug yang menunjuk ke IP LAN:

```bash
cd mobile
npm install
CAPACITOR_SERVER_URL=http://192.168.1.14:3333 npm run sync
cd android
./gradlew :app:assembleDebug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

Install ke HP yang terhubung:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Debug build mengizinkan HTTP lokal. Release build **tidak** mengizinkan cleartext.

## Build release internal

Buat keystore di luar repo, lalu set environment:

```bash
export DSI_KEYSTORE_PATH=/home/user/.config/dsi-purchase/dsi-purchase-release.jks
export DSI_KEYSTORE_PASSWORD='...'
export DSI_KEY_ALIAS=dsi-purchase
export DSI_KEY_PASSWORD='...'
export DSI_VERSION_CODE=1
export DSI_VERSION_NAME=1.0.0

cd mobile
CAPACITOR_SERVER_URL=https://purchase.example.com npm run sync
cd android
./gradlew :app:assembleRelease
```

Hasil: `android/app/build/outputs/apk/release/app-release.apk` (sudah ditandatangani jika env keystore diisi).

- Jangan commit `.jks`, password, atau `keystore.properties`.
- Backup keystore. Tanpa keystore yang sama, update APK tidak bisa dipasang di atas versi lama.
- Naikkan `DSI_VERSION_CODE` setiap rilis. `GET /api/app-version` memberi tahu klien versi terbaru.
- Release APK hanya boleh menunjuk domain HTTPS.

## ARCore

- `ARCore` bersifat **optional**; APK tetap terpasang di HP tanpa ARCore.
- `DsiMeasure.isSupported()` memberi status dan alasan.
- Jika ARCore belum terpasang, activity akan membuka Google Play Services for AR.
- Jika perangkat tidak mendukung, tombol AR tidak muncul dan pengguna memakai **Ukur di Foto + Penggaris**.
- Pengukuran adalah titik-ke-titik, bukan deteksi otomatis penuh.
- ARCore kurang akurat untuk barang kecil; arahkan pengguna ke pengukuran foto.

## Update versi

1. Naikkan `versionCode`/`versionName` lewat env build.
2. Set `APP_VERSION`, `APP_BUILD`, `APP_MIN_VERSION`, `APP_APK_URL`, `APP_RELEASE_NOTES` di VPS.
3. Unggah APK ke URL unduhan internal.
4. APK lama akan menampilkan banner versi baru dari `/api/app-version`.

## Catatan produksi

- Web dan worker AI harus berjalan sebagai service systemd (lihat `docs/DEPLOY_VPS.md`).
- `client_max_body_size 70m` wajib di Nginx untuk enam foto.
- `UPLOAD_PATH` boleh absolut di VPS; helper `resolveUploadPath` menangani volume persisten.
- Jangan mengarahkan APK produksi ke IP LAN.
