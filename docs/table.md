# Table: status and next steps

Dokumen ini untuk melanjutkan Table. Keputusan di sini milik user; kode di builder-core yang menjalankannya.

## Status: dijeda (2026-12-04)

Table dijeda atas keputusan user. Yang sudah ada: slice 1a sampai 1c, dan Add column (tombol Col, slot `columns: 'cells'`, `addColumn` di midas.js). Lebar per kolom = lebar sel sendiri. Add column belum dicek di browser pane. Lanjutan (sorting, kolom checkbox, striped, sticky header, Size yang diteruskan) menunggu pekerjaan engine lewat pola list yang sedang direncanakan.

## Keputusan user (2026-12-03)

- **Lebar kolom:** per kolom bisa diatur, atau Auto (= fill). Lebar disimpan sebagai daftar di Table; sel di baris ke-n memakai lebar kolom ke-n, jadi baris tetap sejajar.
- **Tambah kolom:** satu aksi "Add column" di Table menambah satu sel ke header dan setiap baris, sekaligus satu entri lebar baru. Jumlah sel selalu sama di semua baris.
- **Size:** lima mode penuh, xs sampai xl (tidak dipetakan dari small, middle, large antd).
- **Cakupan:** header dan baris, sorting, kolom checkbox untuk memilih baris, striped, dan sticky header.

## Status per slice

| Slice | Template | Status | Catatan |
|---|---|---|---|
| 1a | `antd-table-cell` ([table-cell.js](../packages/builder-core/src/templates/table-cell.js)) | selesai di kode | Teks, Size xs..xl, marker `header` menukar isi ke `bg-subtle` dan teks ke gaya tebal. Belum ada divider bawah. |
| 1b | `antd-table-row` ([table-row.js](../packages/builder-core/src/templates/table-row.js)) | selesai di kode | Kotak `cells` berisi tiga sel awal, minimal satu. Sel mengisi baris (fill). Prop `header` dikopi ke tiap sel lewat `propagate`. Plus hanya menambah ke baris itu. |
| 1c | `antd-table` ([table.js](../packages/builder-core/src/templates/table.js)) | selesai di kode | Kotak `head` berisi tepat satu baris header (`header: true`). Kotak `rows` berisi dua baris awal. Lebar root 720. |
| engine | daftar lebar kolom + tambah kolom | belum | Lihat "Yang belum" di bawah. |

Tes: `table-cell.test.js`, `table-row.test.js`, `table.test.js`. Semua template masuk urutan registry, model konformansi, dan jumlah master di `design-system*.test.js`, `custom-templates.test.js`, `behavior-panel.test.js`. builder-core: 3078 lulus, 0 gagal (2026-12-03).

## Yang belum

1. **Lebar per kolom = lebar sel sendiri** (keputusan user 2026-12-04, tanpa prop daftar). Tiap sel punya lebar node (fill atau fixed) yang diatur desainer di kanvas. Belum dicek di Play dan export.
2. **Add column (dibuat 2026-12-04).** Slot `head` dan `rows` punya `columns: 'cells'`; slot-list memberi entri `columns`, panel menaruh tombol "Col", dan `addColumn` (midas.js) menambah satu sel (seed) ke setiap baris. Sel baru mengisi (Auto). Belum ada tes browser dan belum diuji di studio.
3. **Size tidak diteruskan.** Mengubah Size di Table tidak mengubah baris yang sudah ada (hanya saat dibuat, lewat `seed.follow`). Sama dengan Tabs. Perlu aturan "nested Size" di engine.
4. **Sorting.** Butuh ikon sort di `ICON_SET` dan state sort di header.
5. **Kolom checkbox.** Kolom pilihan di kiri untuk memilih baris.
6. **Striped.** Baris berselang-seling, butuh state berbasis indeks baris.
7. **Sticky header.** Butuh `position: sticky` di codegen dan Play.
8. **Divider bawah sel.** Sel belum punya garis bawah; antd menggambarnya.
9. **Belum dicek di studio.** Canvas dan Play belum diverifikasi untuk Table, Row, atau Cell. Parity browser belum dibuat.

## Cara mulai besok

1. Baca [AGENTS.md](../AGENTS.md) bagian Antrean (entri Table) dan `docs/behavior-spec.md`.
2. Jalankan `npm test --workspace @midas/builder-core` untuk memastikan baseline 3078 hijau.
3. Mulai dari engine: tipe prop daftar, lalu lebar per indeks, lalu aksi tambah kolom. Tiap langkah dengan tes dulu.
4. Setelah itu, cek Table di studio: buat frame, template, Auto Fix, lalu bandingkan canvas dan Play. Jangan pakai Generate Design System untuk tes (aturan di AGENTS).

## Catatan

- Perubahan Tabs (stacking, `codegen.js`, `tab-layout-owners.test.js`) dan seluruh Table (1a sampai 1c, template dan tes) masih di working tree dan belum di-commit. Commit terakhir yang ditolak classifier adalah saat mencoba commit perbaikan stacking.
- Dokumen ini tidak menyimpan kredensial. Akun dev ada di `apps/server/.env.example`.
