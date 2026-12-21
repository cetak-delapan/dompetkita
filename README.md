# DompetKami

Progressive Web App (PWA) pencatat keuangan keluarga yang ramah mobile, mendukung mode offline, multi-anggota dengan kode undangan, sinkron saldo otomatis antar dompet (Cash, Bank, E-Wallet, Tabungan), laporan harian/mingguan/bulanan, export CSV & PDF, anggaran, tagihan rutin, target tabungan, serta hutang/piutang.

## Stack Teknologi (100% Gratis / Free Tier)

- **Frontend**: Vite + React + TypeScript + Tailwind CSS v4 + Recharts + `vite-plugin-pwa`
- **Backend & Penyimpanan**: Firebase Authentication & Cloud Firestore (Spark Plan gratis)
- **Deploy**: GitHub + Vercel

## Langkah Menjalankan di Lokal

1. Masuk ke folder project dan install dependencies:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
3. Isi variabel `VITE_FIREBASE_*` dari Firebase Console (lihat bagian Setup Firebase di bawah).
4. Jalankan development server:
   ```bash
   npm run dev
   ```

## Panduan Setup Firebase (Spark Plan Gratis)

1. Buka [Firebase Console](https://console.firebase.google.com/) lalu klik **Add project**.
2. Daftarkan aplikasi Web (`</>`), beri nama `dompetkami`, lalu salin objek `firebaseConfig` ke file `.env`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Buka **Build > Authentication > Sign-in method**:
   - Aktifkan **Email/Password**
   - Aktifkan **Google**
4. Buka **Build > Firestore Database > Create database** (pilih lokasi terdekat, misal `asia-southeast2` Jakarta).
5. Buka tab **Rules** di Firestore Database, tempelkan seluruh isi file `firestore.rules`, lalu klik **Publish**.

## Push ke GitHub & Deploy ke Vercel

1. Inisialisasi git dan push ke repositori GitHub kamu:
   ```bash
   git init
   git add .
   git commit -m "Initial commit DompetKami PWA"
   git branch -M main
   git remote add origin https://github.com/USERNAME/dompetkami.git
   git push -u origin main
   ```
2. Buka [Vercel](https://vercel.com/), klik **Add New > Project**, lalu import repo `dompetkami`.
3. Di bagian **Environment Variables**, tambahkan semua variabel `VITE_FIREBASE_*` seperti di file `.env`.
4. Klik **Deploy**. File `vercel.json` sudah menyiapkan rewrite SPA dan header PWA.
5. Setelah mendapatkan URL Vercel (misal `https://dompetkami.vercel.app`), tambahkan domain tersebut ke **Firebase Console > Authentication > Settings > Authorized domains** agar login Google berfungsi di production.

## Catatan Penggunaan Bersama Keluarga

- Anggota pertama mendaftar lalu memilih **Buat Baru** untuk membuat grup keluarga (otomatis menjadi Admin dan mendapatkan 2 dompet awal serta kategori default Indonesia).
- Admin membagikan **Kode Undangan 6 karakter** atau link undangan dari menu **Keluarga**.
- Anggota keluarga lain mendaftar dengan Google atau Email/Password, memilih **Gabung Kode**, dan seluruh data langsung tersinkron real-time.
