# Setup lokal Midas (developer baru)

Panduan dari nol sampai Studio bisa dibuka dan ada akun. Semua data (akun, file desain, library) disimpan di server lokal masing-masing, di Postgres dan SeaweedFS lewat Docker, dan tidak ikut Git.

## 1. Prasyarat

- **Node.js 26** (`node -v`; versi ada di `.nvmrc`). Dokumen lama yang menyebut Node 22 sudah tidak berlaku.
- **Docker Desktop** (harus berjalan sebelum `infra:up`).
- **Rust toolchain** (dibutuhkan untuk core WASM):
  ```bash
  # pasang rustup dari https://rustup.rs, lalu:
  rustup target add wasm32-unknown-unknown
  cargo install wasm-pack --locked
  ```
  `scripts/build-core.mjs` berjalan otomatis sebagai pre-hook `dev`, `build`, dan `test`. Bila `cargo`, `rustc`, atau `wasm-pack` tidak ada, skrip berhenti dan menyebut yang hilang. Hasilnya di `packages/builder-core/src/core/pkg` (tidak di-commit). Build dilewati selama hasil masih lebih baru dari sumber Rust. `npm run build:core` memaksa build ulang.
- **Git**.
- Port kosong: `4000` (API), `5173` (Studio dev), `5433` (Postgres), `8333` (S3/SeaweedFS). Port `5174` dipakai test browser.

## 2. Ambil kode dan buat branch kerja

Kode terbaru ada di `main`. Kerjakan perubahan di branch sendiri, jangan langsung di `main`.

Belum pernah clone:

```bash
git clone https://github.com/alkhamil/midas.git
cd midas
git checkout -b feat/<nama>
```

Sudah punya repo:

```bash
git checkout main
git pull origin main
git checkout -b feat/<nama>
```

Push branch pertama kali dengan `git push -u origin feat/<nama>`, lalu buka pull request ke `main` di GitHub.

## 3. Install dan infrastruktur

```bash
npm install
npm run infra:up
cp apps/server/.env.example apps/server/.env
npm run db:migrate
```

`infra:up` menyalakan Postgres (`:5433`) dan SeaweedFS (`:8333`) lewat `docker-compose.yml`. Bucket S3 dibuat otomatis saat API pertama kali jalan. Isi `apps/server/.env` dijelaskan di [README](../README.md#konfigurasi-server).

## 4. Jalankan API dan Studio

Dua terminal terpisah:

```bash
npm run dev:server       # API di http://127.0.0.1:4000
```

```bash
npm run dev:studio       # Studio di http://127.0.0.1:5173 (proxy /api dan /mcp ke :4000)
```

Buka http://127.0.0.1:5173.

Di Windows, jalankan keduanya di terminal terpisah (tidak lewat `npm run dev` gabungan).

## 5. Login

Tidak ada pendaftaran. Saat server start, **seeder** membuat akun administrator (`admin@midas.local` / `admin12345`; ubah lewat `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` di `apps/server/.env`). Login dengan akun itu, lalu buat akun lain di **Home → Users**. Ganti password lewat menu avatar → *Change password*.

## 6. Menjalankan test

```bash
npm test --workspace @midas/builder-core                 # unit builder-core
npm test --workspace @midas/studio                       # unit studio
npm test --workspace @midas/server                       # API, butuh Postgres jalan
npm run test:browser --workspace @midas/studio           # browser (Playwright), butuh Docker
```

Test server memakai database uji terpisah, jadi database dev tidak tersentuh. Test browser menjalankan server sendiri. Jangan jalankan dua test browser bersamaan, dan hentikan run lama yang masih hidup (port 4000 dan 5174) sebelum memulai, karena server yang sudah jalan dipakai ulang dan database-nya ikut dipakai.

Setelah `git pull` yang membawa migrasi baru di `apps/server/drizzle`, jalankan `npm run db:migrate` lagi. Server menolak mulai bila ada migrasi tertinggal dan menyebut namanya. Tanpa itu, `GET /api/libraries` gagal dengan 500 (`column libraries.docs_public does not exist`).

## 7. Masalah umum

| Gejala | Solusi |
|---|---|
| API tidak bisa konek database (ECONNREFUSED ke `:5433`) | Pastikan Docker Desktop berjalan, lalu `npm run infra:up`. Seeder gagal bila Postgres belum siap. |
| `build-core: cargo is not available` atau `wasm-pack` tidak ada | Pasang Rust dan `wasm-pack` seperti di bagian 1, lalu jalankan ulang perintah. |
| Studio memanggil API lama atau tidak merespons | Hentikan proses di port 4000, lalu jalankan ulang `npm run dev:server`. |
| Request balas **503** `api_unavailable` | API belum siap (migrasi, seeder, atau bucket S3 masih berjalan), atau sudah mati. Tunggu beberapa detik lalu coba lagi. Cek jendela server. |
| Request balas **500** tanpa pesan | Error di server. Lihat log API: baris `request failed` dan `server error response` menyebut route dan error-nya. |
| `GET /api/libraries` gagal dengan 500 | Migrasi belum dijalankan: `npm run db:migrate`. |
| Studio mati tiba-tiba setelah sesi HMR panjang | Jalankan ulang `npm run dev:studio`. Bila berulang, catat langkah terakhir sebelum mati. |
| Browser test gagal dengan 503 atau timeout, atau dialog "changed somewhere else" | Hentikan run lama yang masih berjalan (port 4000 dan 5174), lalu jalankan ulang. Jalankan sekali lagi bila lulus saat diulang sendiri. |

File `.midas` besar di `scripts/ant-design/` (sekitar 6,7 MB) tidak dibaca server saat start dan tidak berada di folder yang dipantau Vite.
