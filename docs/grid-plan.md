# grid-plan.md: Grid per frame (12 kolom desktop, 4 kolom mobile)

Status: Fase 1 sampai 6 selesai (2026-12-13), Layout menyusul. Fase 1 selesai (`geometry/grid.js`, `test/grid.test.js`); Fase 2 (canvas: `gridTracks`, `down`, `place` di midas.js) dan Fase 3 (panel: segmented Columns 12|4 `data-grid-cols`, field Column span `colSpan` pada anak grid lewat `colSpanPatch`, overlay kolom frame grid yang dipilih di `drawLayoutGrids`) dibangun. Fase 4 (Play) selesai: `flexOf` memberi `display: grid` + `repeat(N, minmax(0, 1fr))`, anak memberi `grid-column: span k` tanpa lebar sendiri (`gridChildSizing` di `behavior-engine/layout.js`, tes `grid-play.test.js`); belum dibandingkan dengan canvas di browser. Fase 5 (export) selesai di jalur screen: `library/screen.js` memberi `display: grid`, `repeat(N, minmax(0, 1fr))`, `column-gap`/`row-gap` dan `gridColumn` (`span k / span k`, satu baris penuh `1 / -1`); `library/tailwind.js` menamainya `grid`, `grid-cols-12|4`, `col-span-k`, `col-span-full`, `gap-x-[Npx]`, `gap-y-[Npx]` (tes `grid-export.test.js`). Gutter masih nilai dari node, belum variabel `--grid-gutter` (screen.js belum mengikat gap ke variabel); master komponen template tidak memakai grid, jadi `codegen.js` tidak berubah. Fase 6 selesai (2026-12-13): `grid-parity.browser.test.mjs` lulus, 22 layer pada frame 12 kolom, 4 kolom dan perataan tengah, selisih terbesar canvas lawan Play 0,01px (gerbang 0,5px); itu juga memverifikasi Fase 2 dan 4 di browser. Panel Fase 3 dan overlay kolom dilihat di browser 2026-12-13 (segmented 12|4 mengganti `gridCols` dan menjepit span, field Column span menyimpan `colSpan` dan menghapusnya pada baris penuh, overlay kolom tergambar di frame terpilih); `maskEdges` belum dipakai karena anaknya frame tanpa teks. Empat keputusan di bagian 3 sudah final.

Konteks: keputusan 2026-11-25 (AGENTS.md, "Grid layout") menyebut grid sebagai CSS grid 12 kolom dengan kelas gaya Tailwind. Ditunda 2026-11-26 karena belum ada komponen yang butuh. Sekarang dibutuhkan oleh Layout (P1 Batch C) dan isi halaman (form dua kolom, deretan Card, dashboard). Setiap frame bisa memilih grid-nya: desktop 12 kolom, mobile 4 kolom.

## 1. Kondisi sekarang

Catatan lama "butuh layout type baru di model" tidak akurat lagi.

- Ada: canvas (`apps/studio/src/engine/midas.js`) sudah punya `layout: 'grid'` dengan `gridCols`, gap dan gap silang, dipilih dari panel Layout mode. Lebar kolomnya dihitung dari konten terbesar per kolom (`gridTracks`).
- Belum ada: kolom sama lebar (12 atau 4), `colSpan` per anak, dan gambar grid di Play dan export (tidak ada `grid-template` di builder-core).

## 2. Rencana

Fase 1. Model dan aturan murni (builder-core, tdd)
- Frame: `gridCols` dengan pilihan 12 (desktop) atau 4 (mobile).
- Anak di frame grid: `colSpan` 1 sampai N, dijepit ke jumlah kolom. Span satu baris penuh disimpan sebagai penuh, bukan angka 12.
- Satu fungsi murni menghitung posisi kolom dan baris dari urutan anak dan span-nya. Canvas, Play dan codegen memakai fungsi yang sama.
- Cek `commit-scope.js`: `gridCols` dan `colSpan` masuk `PLAIN_KEYS` bila layer biasa, atau commit mengambil jalur penuh.

Fase 2. Canvas
- Kolom `1fr` sama lebar: lebar kolom = (lebar dalam − gutter) / N.
- Lebar anak = span × kolom + (span − 1) × gutter. Lebar itu dimiliki span, bukan hug atau fill (aturan `fixBoundAxes`/`sizingOf` tetap berlaku untuk lebar yang di-bind).
- Tinggi baris = anak tertinggi di baris itu.
- Gutter memakai gap dan gap silang yang ada, margin memakai padding. Keduanya tetap bisa di-bind ke variabel.

Fase 3. Panel Design
- Mode Grid menampilkan pilihan Columns 12 atau 4.
- Anak dari frame grid menampilkan Column span (stepper).
- Overlay kolom pada frame yang dipilih memakai gambar layout guide Columns yang sudah ada.

Fase 4. Play
- `display: grid`, `grid-template-columns: repeat(N, minmax(0, 1fr))`, `grid-column: span k` per anak (`prototype/dom-tree.js`, `layout.js`).

Fase 5. Export (codegen)
- Nama kelas Tailwind dan CSS-nya ikut di stylesheet komponen, tanpa dependensi Tailwind:
  - `grid grid-cols-12` = `grid-template-columns: repeat(12, minmax(0, 1fr))`; `grid-cols-4` untuk mobile.
  - `col-span-k` = `grid-column: span k / span k`; span penuh = `col-span-full` (`grid-column: 1 / -1`), benar di 12 dan 4 kolom.
  - Gutter: `gap-x-[var(--grid-gutter)]` dan `gap-y-[var(--grid-row-gap)]`, nilai dari variabel Midas, bukan skala Tailwind (`gap-6` selalu 24px).
- Export frame utuh menunggu screen emitter (docs/slots.md), yang belum dibangun. Yang jalan sekarang: node di dalam master komponen.

Fase 6. Parity browser
- `grid-parity.browser.test.mjs`: canvas dan Play untuk frame 12 dan 4 kolom dengan span campuran, gerbang geometri 0,5px, `maskEdges` untuk teks.

Sesudahnya: Layout (Header, Sider dengan Menu, Content sebagai grid, Footer) dibangun di atas grid ini (selesai 2026-12-13: `antd-layout` sebagai shell empat slot, `antd-header`, `antd-content` dengan kotak grid 12 kolom, `antd-footer`).

## 3. Keputusan (disetujui user, 2026-12-13)

1. Grid lama (kolom berdasar konten) diganti, bukan dipertahankan. Alasan: aturan tanpa legacy, dan dua semantik tidak bisa hidup berdampingan sebagai satu mode.
2. Pilihan 12 atau 4 dipilih manual per frame, tidak otomatis mengikuti lebar frame. Desktop dan mobile adalah dua frame terpisah. Responsif satu komponen (`md:col-span-6`) tidak termasuk.
3. Span default anak baru = satu baris penuh. Anak menumpuk dulu lalu dikecilkan. Alternatif: span 1, yang membuat 12 sel kecil.
4. Export memakai nama kelas Tailwind dan CSS sendiri, tidak mewajibkan Tailwind terpasang. Alternatif: hanya kelas Tailwind, yang membuat export bergantung pada Tailwind di proyek tujuan.

## 4. Di luar cakupan

- Tablet (8 kolom), jumlah kolom bebas, row-span, dan breakpoint otomatis.
- Responsif satu komponen lewat awalan breakpoint.
- Drag-resize span langsung di canvas (span diatur dari panel dulu).
