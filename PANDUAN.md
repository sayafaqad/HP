# Pasang aplikasi HP

## 1. Firebase (console.firebase.google.com)
1. **Create project**, lalu tambahkan **Web app** (ikon `</>`).
2. Salin `apiKey`, `authDomain`, `projectId`, `appId` ke `firebase-config.js`.
3. **Authentication > Sign-in method**: aktifkan **Google**.
4. **Firestore Database > Create database** (mode production, lokasi asia-southeast2).
5. Tab **Rules**: tempel isi `firestore.rules`, lalu **Publish**.

## 2. GitHub Pages (github.com)
1. Buat repository baru, **Public**, misalnya `hp`.
2. **Add file > Upload files**: unggah semua file (hasil ekstrak zip), lalu **Commit**.
3. **Settings > Pages**: Source **Deploy from a branch**, branch `main`, folder `/root`, **Save**.
4. Firebase **Authentication > Settings > Authorized domains**: tambahkan `USERNAMEKAMU.github.io`.

## 3. Pasang di HP
Buka `https://USERNAMEKAMU.github.io/hp/` di Chrome > menu ⋮ > **Tambahkan ke layar utama**.
(iPhone: Safari > Bagikan > Tambah ke Layar Utama.)
