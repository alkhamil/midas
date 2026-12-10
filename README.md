# Midas

Midas adalah editor desain (clone Figma di sisi canvas) dengan **design system otomatis**: komponen dibangun dari *template* berbasis perilaku (variant, state, slot, ikon), variabel (token) dibuat dan dihubungkan otomatis, dan halaman *Play* menjalankan prototipe langsung dari pohon layer.

Midas berjalan sebagai dua bagian: **Studio** (aplikasi React + Vite di browser, dan shell desktop lewat Tauri) dan **server** (Fastify + Postgres + object storage S3). Data disimpan di server, bukan di browser.

> Status: belum rilis produk (*not a released product*). Tidak ada kompatibilitas mundur, migrasi, atau shim lama. File lama yang tidak cocok dengan skema saat ini dibuat ulang.

## Fitur utama

| Area | Yang ada sekarang |
|---|---|
| **Canvas** | Frame, teks, bentuk, vektor, boolean, grup, komponen dan instance, auto layout, constraint, guides, fill (solid, gradient, pattern, gambar, video), stroke dengan paint, efek, undo/redo. |
| **Variabel** | Koleksi dengan mode (Primitives → Semantic → komponen), tipe warna, angka, string, typography, dan effect. Editor typography tersendiri. |
| **Behavior engine** | Template komponen berbasis skema (`packages/builder-core/src/templates/`): props, variant, state persisten dan preview, slot (termasuk slot konten), ikon yang dikelola, teks yang dikelola, dan diagnostik. |
| **Design System otomatis** | *Generate Design System* (tab Assets) membuat semua template terdaftar, termasuk Custom template milik dokumen, di halaman "Design System" dengan demo instance. |
| **Play** | Prototipe interaktif dari pohon layer: aksi (navigasi, overlay, variabel), toggle dan state, popup, sort tabel, dan tombol dismiss. |
| **Library** | Publish komponen dan variabel sebagai versi bernomor, pakai di file lain, lalu Update. |
| **Komponen** | Lebih dari 30 template bergaya antd (antd sebagai acuan struktur, bukan salinan piksel): Button, Input, InputNumber, Checkbox, Radio, Radio Group, Switch, Select, Tabs, Table, Card, Alert, Toast, Tag, Badge, Breadcrumb, Pagination, List, Dialog, Skeleton, Spin, Statistic, Typography, Divider, dan lainnya. Daftar terbaru ada di `templates/`. |
| **MCP** | Server MCP di `/mcp` untuk asisten AI: membaca file dan komponen, dan (dengan token tulis) mengantre perubahan yang diterapkan tab Studio. |
| **Desktop** | Shell Tauri (`src-tauri/`) dengan tab file dan Play. |

Spesifikasi dan keputusan desain ada di [docs/](docs/README.md). Sumber kebenaran untuk perilaku engine: [docs/behavior-spec.md](docs/behavior-spec.md).

## Struktur repo

npm workspaces, ditambah crate Rust dan shell desktop:

```text
apps/
├── studio/          Midas Studio (React + Vite). Engine canvas: src/engine/midas.js
│                    Test unit: test/*.test.js. Test browser (Playwright): test/browser/
└── server/          Midas API (Fastify + Drizzle + Postgres + S3)
                     src/routes/ (auth, files, kv, libraries, users, tokens, mcp, registry, docs)
                     src/db/ (skema, migrasi di drizzle/, seeder)
packages/
└── builder-core/    Logika murni (tanpa React): skema template, behavior engine, prototype/Play DOM,
                     geometri, library, dan core WASM (src/core/pkg, dibangkitkan)
crates/
├── midas-core/      Core Rust (geometri, stroke area, dll.)
└── midas-wasm/      Binding WASM untuk midas-core (dipakai builder-core)
src-tauri/           Shell desktop Tauri 2
scripts/             Generator: base tokens, fixture, model template, desain sampel, build core
infra/seaweedfs/     Konfigurasi S3 lokal (SeaweedFS) untuk docker-compose
docs/                Dokumen spesifikasi, panduan, dan status (indeks di docs/README.md)
```

## Prasyarat

- **Node.js 26** (`.nvmrc`, `engines`). Dokumen lama yang menyebut Node 22 sudah tidak berlaku.
- **Docker Desktop** (berjalan), untuk Postgres dan S3 lokal.
- **Rust toolchain**: `rustup` (cargo, rustc), target `wasm32-unknown-unknown`, dan `wasm-pack`. Dipasang sekali:

  ```bash
  rustup target add wasm32-unknown-unknown
  cargo install wasm-pack --locked
  ```

  `scripts/build-core.mjs` membangun core WASM ke `packages/builder-core/src/core/pkg` (tidak di-commit). Skrip ini berjalan otomatis sebagai *pre-hook* `dev`, `build`, dan `test` di server, studio, dan builder-core. Tanpa Rust, skrip itu berhenti dan menyebut tool yang hilang.

## Menjalankan secara lokal

Panduan lengkap untuk developer baru: [docs/setup-lokal.md](docs/setup-lokal.md). Ringkasnya:

```bash
npm install
npm run infra:up                     # Postgres :5433, S3 (SeaweedFS) :8333 (Docker harus berjalan)
cp apps/server/.env.example apps/server/.env
npm run db:migrate
npm run dev:server                   # API di http://127.0.0.1:4000
npm run dev:studio                   # Studio di http://127.0.0.1:5173 (proxy /api dan /mcp ke :4000)
```

Login dengan administrator dari seeder: `admin@midas.local` / `admin12345` (default lokal, bisa diubah lewat `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD`). Tidak ada pendaftaran. Akun lain dibuat administrator di **Home → Users**.

Setelah `git pull` yang membawa migrasi baru, jalankan lagi `npm run db:migrate`. Server menolak mulai bila ada migrasi yang belum jalan dan menyebut namanya.

### Perintah utama

| Perintah | Fungsi |
|---|---|
| `npm run infra:up` / `infra:down` | Nyalakan / matikan Postgres dan SeaweedFS (Docker Compose) |
| `npm run db:migrate` | Terapkan migrasi Drizzle |
| `npm run db:seed --workspace @midas/server` | Jalankan seeder administrator secara manual |
| `npm run dev:server` / `dev:studio` | Server dan Studio mode dev |
| `npm run dev:desktop` | Shell desktop Tauri mode dev |
| `npm run build` | Build semua workspace (studio, server) |
| `npm run build:core` | Paksa build ulang core WASM |
| `npm run build:desktop` | Build installer desktop |

### Test

```bash
npm test --workspace @midas/builder-core      # unit builder-core (node --test)
npm test --workspace @midas/studio            # unit studio (node --test)
npm test --workspace @midas/server            # API (butuh Postgres jalan; pakai database uji sendiri)
npm run test:browser --workspace @midas/studio   # Playwright: parity canvas vs Play, ekspor, interaksi
```

Test browser memakai Chromium yang sudah terpasang, menjalankan server sendiri (`test/browser/global-setup.mjs`), dan menulis screenshot ke `.artifacts/` di root repo (tidak di-commit). Port Studio test default 5174, bisa diubah dengan `MIDAS_STUDIO_PORT`. Jangan jalankan dua test browser bersamaan karena berbagi server dan database.

## Konfigurasi server

Variabel dibaca dari `apps/server/.env` (contoh di `apps/server/.env.example`).

| Variabel | Fungsi | Default lokal |
|---|---|---|
| `PORT`, `HOST` | Alamat listen API | `4000`, `127.0.0.1` (di container `0.0.0.0`) |
| `DATABASE_URL` | Koneksi Postgres | `postgres://midas:midas@127.0.0.1:5433/midas` |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET` | Object storage (SeaweedFS lokal, Cloudflare R2 di deploy) | `http://127.0.0.1:8333`, `us-east-1`, `midas`, `midas`, `midas` |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME`, `SEED_ADMIN_PASSWORD` | Administrator pertama (seeder) | `admin@midas.local`, `Administrator`, `admin12345` |
| `BODY_LIMIT_MB` | Ukuran body maksimum untuk impor file besar | `512` |
| `COOKIE_SECURE` | Cookie sesi hanya lewat HTTPS | `false` lokal, `true` di deploy |
| `AUTO_MIGRATE` | Terapkan migrasi saat start | tidak diatur |
| `STUDIO_DIST` | Lokasi hasil build Studio yang disajikan server | tidak diatur |

Di production, password seeder yang tidak diisi dibuat acak dan dicetak sekali di log.

## Akun, role, dan akses

- **Seeder**: administrator dibuat saat server start (dan lewat `db:seed`). Akun yang sudah ada tidak ditimpa passwordnya.
- **Role**: *Administrator* (semua file, kelola user), *Editor* (buat dan ubah file yang boleh dibuka), *Viewer* (hanya melihat).
- **Cakupan akses**: *Semua file*, atau *terpilih* (folder beserta isinya, dan file tertentu), ditambah file yang dibuat sendiri.
- Akun bisa dimatikan tanpa dihapus. Mematikan, mengganti password, atau mengubah role dan akses langsung mengakhiri sesinya. Selalu ada minimal satu administrator aktif.
- Ganti password: menu avatar → *Change password*.

## Penyimpanan

| Data | Lokasi |
|---|---|
| Daftar file, folder, metadata dokumen (pages, tokens, variabel) | Postgres `design_files` |
| Isi setiap page (`nodes`) | Postgres `design_file_pages` (satu baris per page) |
| Akun, sesi, role, token API | Postgres |
| Record library dan versinya | Postgres `libraries`, `library_versions`, `file_libraries` |
| Snapshot tiap versi library (komponen, variabel, aset) | S3: `libraries/<id>/<versi>.json` |
| Aset gambar | S3: `files/<id>/assets/<assetId>`, metadata di Postgres `assets` |
| File terakhir yang dibuka per user | Postgres `user_kv` |
| Preferensi tampilan editor (tema, grid, lebar sidebar, plugin) | `localStorage` browser |

- Autosave sekitar 1,5 detik setelah perubahan terakhir, hanya page yang berubah. Setiap simpan membawa `version`. Bila server punya versi lebih baru, server menjawab 409 dan user memilih **reload** atau **simpan sebagai salinan**.
- Library dan variabel yang dipakai file lain tidak disimpan di file itu. Keduanya dimuat dari snapshot library saat dibuka.
- File lama di IndexedDB ditawarkan untuk diimpor ke workspace setelah login (`apps/studio/src/legacyStorage.js`).

## Library (komponen bersama)

Di Studio: file desain → **Assets** → **Publish as library**. Pilih komponen yang dibagikan. Setiap publish menjadi versi bernomor (1, 2, 3, ...). File lain di workspace menambahkan library itu lewat **Assets → Libraries → Add**, lalu menerima tombol **Update** saat ada versi baru. Panduan: [docs/workflow.md](docs/workflow.md).

Paket React dari library dan registry npm (`/api/registry`) serta situs dokumentasi (`/docs/<nama>`) sudah ada di server. Lihat [docs/react-package.md](docs/react-package.md) dan [docs/mcp.md](docs/mcp.md).

## MCP (asisten AI)

Server MCP di `POST /mcp` (Streamable HTTP). Setiap user membuat token API pribadi di Studio: avatar/workspace → **API access (MCP)** → **Create**. Token `mdt_…` hanya tampil sekali. Token baru bersifat *read*. Pilih *Read and write* untuk token yang boleh mengubah file.

```bash
claude mcp add --transport http midas https://<alamat-midas>/mcp --header "Authorization: Bearer mdt_xxx"
```

Daftar tool dan alur tulis: [docs/mcp.md](docs/mcp.md). Panduan membuat desain lewat AI: [docs/ai-design-guide.md](docs/ai-design-guide.md).

## Deploy

| Target | Panduan | Catatan |
|---|---|---|
| Render (free) + Neon + Cloudflare R2 | [docs/deploy-gratis.md](docs/deploy-gratis.md), `render.yaml` | Satu service Docker, data di Neon dan R2 |
| Coolify (self-hosted) | [docs/deploy-coolify.md](docs/deploy-coolify.md), `docker-compose.coolify.yml` | Satu stack: app, Postgres, SeaweedFS |

**Blocker saat ini:** `Dockerfile` dan `Dockerfile.coolify` belum memasang toolchain Rust. Karena `prebuild` memanggil `scripts/build-core.mjs`, `npm run build` di image akan gagal sebelum build selesai. Perbaikan yang diperlukan: menambah tahap Rust (atau menyediakan `packages/builder-core/src/core/pkg` yang sudah dibangun) pada Dockerfile.

## Dokumentasi

Indeks lengkap dengan status tiap dokumen: [docs/README.md](docs/README.md).

Untuk memulai:

- [docs/setup-lokal.md](docs/setup-lokal.md): setup dari nol dan masalah umum.
- [docs/workflow.md](docs/workflow.md): library dan alur pemakaian.
- [docs/behavior-spec.md](docs/behavior-spec.md): spesifikasi engine (sumber kebenaran keputusan).
- [docs/roadmap.md](docs/roadmap.md): rencana dan status fase.
- [GLOSSARY.md](GLOSSARY.md): istilah yang dipakai di kode dan dokumen.

Aturan kerja untuk agen dan kontributor ada di [AGENTS.md](AGENTS.md).
