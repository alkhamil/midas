# Spesifikasi pengembangan Midas (kondisi saat ini)

Dokumen ini menjelaskan produk Midas seperti yang dibangun sekarang: arsitektur, model data, API server, dan aturan library. Sumber kebenaran untuk perilaku engine tetap [behavior-spec.md](../behavior-spec.md). Alur pemakaian ada di [workflow.md](workflow.md) dan [../workflow.md](../workflow.md). Status fase ada di [../roadmap.md](../roadmap.md).

Spesifikasi awal yang membahas Code Builder, CLI, registry Verdaccio, dan base code sudah tidak berlaku dan dihapus dari dokumen ini.

---

## 1. Posisi: Midas dibandingkan Figma

Midas adalah editor desain yang menyerupai Figma di sisi canvas, dengan tambahan design system otomatis dan prototipe yang bisa dijalankan.

| Aspek | Figma | Midas |
| --- | --- | --- |
| Canvas, frame, auto layout, variabel | Ada | Ada (canvas dibangun dari pohon layer, sumber kebenaran tampilan) |
| Komponen, variant, component property | Ada | Ada, dibangun dari template berbasis skema (Behavior engine) |
| Design system awal | Dibuat manual | Dibangkitkan dari template lewat **Generate Design System** (tab Assets) |
| Library antar file | Team Library | **Library** dalam workspace: publish versi bernomor, pakai di file lain, Update |
| Prototipe | Tab Prototype | Tab Prototype (aksi, overlay, variabel, toggle) dan **Play** yang menjalankan pohon layer |
| Ikon | Komponen biasa | Komponen dengan nama `Icon/...`, dibangkitkan dengan ikon bawaan (`ICON_SET`) |
| Penyimpanan | Cloud | Server sendiri: Postgres untuk data, S3 untuk aset dan snapshot |
| Akses AI | Plugin | Server MCP (`/mcp`) untuk membaca desain, dan menulis lewat batch `apply_changes` dengan token tulis |

Tidak ada Code Builder, CLI, atau pipeline generate project. Ekspor komponen tersedia dari behavior engine, tetapi bukan produk terpisah.

---

## 2. Arsitektur

```text
 Browser                                   Desktop (Tauri, src-tauri/)
 ┌──────────────────────────────────┐      memuat Studio yang sama
 │ Midas Studio (apps/studio)       │ ◄──────────────────────────────┘
 │ React + Vite                     │
 │ engine canvas: src/engine/       │
 │ midas.js, play.js, atlas, dll.   │
 └──────────┬───────────────────────┘
            │ import
 ┌──────────▼───────────────────────┐        ┌──────────────────────────┐
 │ builder-core (packages/)         │ WASM   │ midas-core (crates/)     │
 │ skema template, behavior engine, │ ◄──────│ geometri, stroke area,   │
 │ Play DOM, library, geometri JS   │        │ dll. (midas-wasm: binding)│
 └──────────────────────────────────┘        └──────────────────────────┘
            ▲
            │ REST + SSE + MCP (HTTP)
 ┌──────────┴───────────────────────┐        ┌──────────────────────────┐
 │ Midas server (apps/server)       │ ─────► │ Postgres (Drizzle)       │
 │ Fastify: routes/, lib/, db/      │        │ metadata, halaman, akun  │
 │ menyajikan Studio hasil build    │ ─────► │ S3 (SeaweedFS / R2)      │
 └──────────────────────────────────┘        │ aset, snapshot library   │
            ▲                                └──────────────────────────┘
            │ token API (mdt_…)
    Asisten AI (klien MCP)
```

- **Studio** adalah satu-satunya UI. Ia menyimpan state editor di memori dan menyimpan ke server lewat autosave.
- **builder-core** tidak bergantung pada React. Ia dipakai Studio dan server (untuk paket library).
- **midas-core** (Rust, WASM) menangani geometri yang berat. Build WASM dijalankan `scripts/build-core.mjs` sebagai pre-hook, sehingga Rust wajib terpasang untuk build apa pun. Dokumen pemasangannya di [setup-lokal.md](../setup-lokal.md).
- **Server** menyimpan semua data. Tidak ada data yang hanya hidup di browser, kecuali preferensi tampilan di `localStorage`.

---

## 3. Library

Library membagikan komponen dan variabel antar file desain dalam satu workspace. File yang membagikan disebut *sumber*, dan file pemakai menyimpan referensi, bukan salinan.

### 3.1. Aturan

- **Identitas**: `libraries.id` = id file sumber. Satu file sumber = satu library.
- **Versi**: setiap publish membuat `library_versions` dengan `seq` naik 1 (1, 2, 3, …). `seq` dipakai Studio untuk mendeteksi versi baru. Versi bersifat immutable.
- **Snapshot**: isi tiap versi (komponen, variabel, aset) disimpan di S3 sebagai `libraries/<id>/<seq>.json`. File pemakai membaca snapshot, bukan file sumber, sehingga perubahan di sumber tidak mengubah pemakai sebelum ia menekan **Update**.
- **Pemakaian**: `file_libraries` mencatat library yang dipakai sebuah file beserta `seq` yang sedang dipakai.
- **Referensi**: salinan komponen di file pemakai membawa `libRef`. Library dimuat ke memori dari snapshot (`libraryCopyId`, `snapshotPageOf`, `libMount`), tidak disimpan ke file. Snapshot di-cache di browser (`libraryCache.js`).
- **Variabel dan gambar** dirujuk dengan cara yang sama dan tidak disimpan ke file (`persistedDocumentOf`). Library yang hilang tampil sebagai `library-missing`.
- **Komponen internal**: nama yang diawali `_` atau `.` dipakai komponen lain, ikut dibagikan, tetapi tidak muncul sendiri di Assets.
- **Nama dengan `/`** menjadi folder di Assets (mis. `Icon/Arrow/Left`).
- **Hapus** (Remove) melepas library dari file pemakai. Komponen dan variabel yang sudah dipakai tetap ada di file itu. Unpublish dilakukan dari Home dan tidak menghapus file sumber.

### 3.2. Ikon

- Komponen ikon berada di page Icons atau bernama `Icon/<nama>`.
- Template yang memerlukan ikon mengambil komponen `Icon/<nama>` pertama dari file. Bila tidak ada, slot tetap ada tanpa gambar dan Diagnostics menampilkan `icon-slot-empty`.
- Generate Design System membuat ikon yang belum ada dari `ICON_SET` (`icon-set.js`), di bagian Icons sebelum template.

### 3.3. Dokumentasi dan paket

Server juga menyajikan dokumentasi library (`/docs/<slug>`, diatur `libraries.docs_public`), paket hasil build library (`/api/libraries/:id/package`, `package.tgz`), dan registry npm (`/api/registry/*`). Cara pakainya ada di [react-package.md](../react-package.md). Status fitur ini perlu dicek di kode sebelum dianggap final; lihat catatan di [README](../../README.md#library-komponen-bersama).

---

## 4. Behavior engine dan template

Komponen dibangun dari template berbasis skema di `packages/builder-core/src/templates/`. Engine itu generik dan dibaca dari skema. Tidak ada kode per komponen di engine.

- Sumber kebenaran keputusan: [behavior-spec.md](../behavior-spec.md). Dibaca sebelum setiap tugas engine.
- Aturan kontrak template (`parts`, `playOnly`, `typography`, `data-node-id`): [component-recipe.md](../component-recipe.md).
- Slot konten dan kebijakan `accepts`/`preferred`: [slots.md](../slots.md).
- Teks yang dikelola (Input): [input-managed-text.md](../input-managed-text.md).
- Pola daftar dan hitungan: [list-pattern.md](../list-pattern.md).
- Tabel: [table.md](../table.md).
- Template data sepenuhnya: `templates/` berisi data. Logika engine tidak boleh masuk ke template.

Aturan data Behavior:

- Semua data Behavior berada di satu kunci `behavior` dengan field `version`.
- Berkas tanpa `behavior` dibuka normal.
- Berkas dengan versi atau bentuk `behavior` yang tidak cocok gagal dibuka dengan error yang jelas. Tidak ada perbaikan diam-diam atau pemuatan sebagian.
- Template kustom dokumen (`custom-<slug>`) disimpan di dalam dokumen (`behavior.templates`).

---

## 5. Play dan prototipe

- **Play** menjalankan pohon layer langsung: DOM dibangun dari node, lalu stylesheet dan aksi dijalankan. Canvas adalah referensi, dan parity canvas dan Play diuji di browser.
- Play dimulai dari frame tingkat atas yang memuat seleksi. Bila tidak ada seleksi, mulai dari flow start, lalu frame pertama.
- Aksi interaksi (navigasi, overlay, variabel, toggle, popup, sort, dismiss) disimpan sebagai daftar aksi per interaksi. Lihat [prototype-spec.md](../prototype-spec.md).
- Overlay dan popup dihitung di `prototype/overlay-place.js` dan `prototype/popup.js`.

---

## 6. Penyimpanan dan model data

Tabel Postgres yang dibuat Drizzle (`apps/server/src/db/schema.ts`):

| Tabel | Isi |
| --- | --- |
| `users` | Akun, password (bcrypt), role, status aktif. |
| `sessions` | Sesi login. Cookie `httpOnly`, berlaku `sessionDays`. |
| `api_tokens` | Token API pribadi (MCP). Hanya hash yang disimpan. Prefix `mdt_`. |
| `user_file_access` | Cakupan akses terpilih per user. |
| `workspaces`, `workspace_members` | Workspace dan keanggotaannya. |
| `design_folders` | Folder di Home. Null berarti root "All files". |
| `design_files` | Daftar file: `meta` JSONB (pages, tokens, variabel), `version`, `thumbnail` (data URL kecil), `trashedAt` (sampah), `deletedAt` (hapus). |
| `design_file_pages` | Isi setiap page (`nodes`), satu baris per page, supaya autosave hanya menulis page yang berubah. |
| `assets` | Metadata aset. File biner ada di S3 (`files/<id>/assets/<assetId>`). |
| `file_ops` | Batch perubahan dari agen (`apply_changes`) yang menunggu diterapkan Studio dan diakui (ack). |
| `user_kv` | State editor per user (mis. file terakhir dibuka). |
| `libraries` | Library: id = file sumber, nama, `docs_public`. |
| `library_versions` | Versi library: `seq`, catatan rilis, `snapshot_key`, jumlah komponen dan variabel, `design_status`. |
| `file_libraries` | Library yang dipakai sebuah file beserta `seq` yang dipakai. |

Aturan penyimpanan:

- Autosave ±1,5 detik setelah perubahan terakhir, hanya page yang berubah. Setiap simpan membawa `version`.
- Server menjawab 409 bila `version` basi. Pengguna memilih reload atau simpan sebagai salinan.
- Server tidak menyimpan data di luar Postgres dan S3, sehingga boleh di-redeploy kapan saja.
- Migrasi ada di `apps/server/drizzle/`. Jalankan `npm run db:migrate` setelah `git pull` yang membawanya. Server menolak mulai bila ada migrasi tertinggal.

---

## 7. API server

Semua route di bawah `/api` memerlukan sesi (cookie) atau token API (`Authorization: Bearer mdt_…`), kecuali yang disebut tanpa akses. Daftar ini diambil dari route di `apps/server/src/routes/`.

| Area | Metode dan path | Keterangan |
| --- | --- | --- |
| Kesehatan | `GET /api/health` | Cek hidup server. |
| Auth | `GET /api/auth/status` | Status autentikasi untuk Studio. |
| | `POST /api/auth/login`, `POST /api/auth/logout` | Sesi cookie. |
| | `GET /api/auth/me`, `POST /api/auth/password` | Profil dan ganti password. |
| Users | `GET /api/users`, `POST /api/users` | Daftar dan buat akun (administrator). |
| | `PATCH /api/users/:id`, `DELETE /api/users/:id` | Ubah role, akses, status; hapus. |
| Token | `GET /api/tokens`, `POST /api/tokens`, `DELETE /api/tokens/:id` | Token API pribadi. Token baru bersifat read. |
| Folder | `GET /api/folders`, `POST /api/folders` | Daftar dan buat folder. |
| | `PATCH /api/folders/:id`, `DELETE /api/folders/:id` | Ubah dan hapus folder. |
| File | `GET /api/files` | Daftar file yang boleh dibuka. |
| | `GET /api/files/:id`, `PUT /api/files/:id`, `PATCH /api/files/:id` | Baca, simpan meta (berbasis `version`), ubah sebagian. |
| | `DELETE /api/files/:id` | Pindah ke sampah atau hapus. |
| | `POST /api/files/import` | Impor file `.midas`. |
| | `GET /api/files/:id/export` | Ekspor file `.midas`. |
| Page | `GET /api/files/:id/pages`, `GET /api/files/:id/pages/:pageId` | Daftar page dan isi satu page. |
| | `PUT /api/files/:id/pages/:pageId`, `DELETE /api/files/:id/pages/:pageId` | Simpan dan hapus page. |
| Aset | `GET /api/files/:id/assets`, `PUT /api/files/:id/assets/:assetId`, `GET /api/files/:id/assets/:assetId` | Daftar, unggah, dan unduh aset. |
| Ops (agen) | `POST /api/files/:id/ops` | Antre batch perubahan. |
| | `GET /api/files/:id/ops/stream` | Aliran batch untuk tab Studio yang membuka file. |
| | `POST /api/file-ops/:opId/ack`, `POST /api/file-ops/:opId/saved` | Studio mengakui batch dan menandai tersimpan. |
| KV | `GET /api/kv`, `GET/PUT/DELETE /api/kv/:key` | State editor per user. |
| Library | `GET /api/libraries`, `GET /api/libraries/:id` | Daftar library dan detail (riwayat versi). |
| | `DELETE /api/libraries/:id` | Unpublish. |
| | `POST /api/libraries/:id/versions` | Publish versi baru. |
| | `GET /api/libraries/:id/snapshot?seq=` | Snapshot satu versi (default terbaru). |
| | `GET /api/libraries/:id/variables.json` | Variabel satu versi. |
| | `GET /api/libraries/:id/package`, `…/package/build`, `…/package.tgz` | Paket library (lihat §3.3). |
| | `GET /api/files/:id/libraries`, `PUT /api/files/:id/libraries` | Library yang dipakai file, dan versi yang dipilih. |
| | `POST /api/libraries/import-legacy` | Pindahkan library dari penyimpanan lama. |
| Registry dan dokumen | `GET /api/registry/*` | Registry npm. |
| | `GET /docs/:slug`, `GET /docs/:slug/versions`, `GET /docs/:slug/icons`, `GET /docs/:slug/components/:name`, `GET /docs/:slug/_/:file` | Situs dokumentasi library. |
| | `GET/PUT /api/libraries/:id/docs` | Dokumentasi dan visibilitas `docs_public`. |
| MCP | `POST /mcp`, `GET /mcp`, `DELETE /mcp` | Server MCP (Streamable HTTP, tanpa sesi). |

Tool MCP dan alur `apply_changes` dijelaskan di [mcp.md](../mcp.md).

---

## 8. Akses

- **Role**: Administrator (semua file, kelola user), Editor (buat dan ubah file yang boleh dibuka), Viewer (hanya melihat).
- **Cakupan**: semua file, atau terpilih (folder beserta isinya, file tertentu, dan file yang dibuat sendiri).
- Token MCP bertindak sebagai pemiliknya. Token read tidak boleh memanggil `apply_changes`.
- Mematikan akun, mengganti password, atau mengubah role dan akses langsung mengakhiri sesinya. Selalu ada minimal satu administrator aktif.
- Tidak ada pendaftaran. Administrator pertama dibuat seeder.

---

## 9. Kualitas dan test

| Lapis | Perintah | Syarat |
| --- | --- | --- |
| Unit builder-core | `npm test --workspace @midas/builder-core` | Rust terpasang (pre-hook WASM). |
| Unit studio | `npm test --workspace @midas/studio` | Rust terpasang. |
| API | `npm test --workspace @midas/server` | Postgres jalan. Memakai database uji terpisah. |
| Browser | `npm run test:browser --workspace @midas/studio` | Docker jalan. Menghasilkan screenshot di `.artifacts/` (tidak di-commit). |

Aturan parity:

- Canvas adalah referensi. Play, dan ekspor JSX/CSS, harus sesuai dengan canvas dalam 0,5 px untuk kotak setiap bagian.
- Perubahan visual diverifikasi dengan screenshot sebelum dilaporkan selesai.
- Test browser dijalankan satu per satu, tidak bersamaan.

---

## 10. Status

Status fase, item yang sudah diuji unit, dan item yang belum diverifikasi di browser ada di [roadmap.md](../roadmap.md). Catatan known issues dan keputusan kode ada di [AGENTS.md](../../AGENTS.md).
