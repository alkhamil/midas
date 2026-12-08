# Table: status and next steps

Dokumen ini untuk melanjutkan Table. Keputusan di sini milik user; kode di builder-core yang menjalankannya. Status terakhir: 2026-12-08.

## Keputusan user

- **Lebar kolom (2026-12-08):** seperti antd. Setiap kolom mengikuti lebar isinya, lalu sisa lebar tabel dibagi rata. Tabel 720 px.
- **Sortable (2026-12-08):** satu switch di Table, bukan per kolom, dan tidak ada prop berbentuk daftar. Sort hanya di Play.
- **Ikon sort (2026-12-08):** dua segitiga bertumpuk (caret atas dan bawah seperti antd). Sumber ikon (Lucide atau Solar) belum dipilih.
- **Padding sel (2026-12-08):** mengikuti antd. Small 8/8 untuk xs dan sm, middle 12/8 untuk md, default 16/16 untuk lg dan xl. Warna header tetap token Midas.
- **Lebar per kolom manual** (tanpa engine baru): tidak dikerjakan. Yang dipakai sekarang adalah aturan antd di atas.
- **Cakupan awal (2026-12-03):** header dan baris, sorting, kolom checkbox, striped, sticky header.

## Status

| Bagian | Status | Catatan |
|---|---|---|
| Table, Row, Cell | selesai di kode | Tiga template: [table.js](../packages/builder-core/src/templates/table.js), [table-row.js](../packages/builder-core/src/templates/table-row.js), [table-cell.js](../packages/builder-core/src/templates/table-cell.js). Header row satu, body dua baris awal, Plus menambah baris. |
| Add column (Col) | selesai di kode, diuji di browser | Tambah sel di header dan setiap baris. Baris baru mengambil jumlah kolom tabel (`matchColumns`). |
| Sortable | selesai, diuji di browser | Switch di Table, diteruskan lewat header row ke header cell. Indikator dibuat dan dihapus dari layer tree (bukan disembunyikan), termasuk untuk kolom dan baris baru. |
| Sort di Play | selesai, diuji di browser | Klik kolom: none, asc, desc. Hanya satu kolom aktif. Angka diurutkan sebagai angka, sisanya sebagai teks. Export tidak punya state sort. |
| Ikon sort | placeholder | Dua caret 12 x 6 (`caretWidth`, `caretHeight`), jarak `caretGap` 2 px. Bentuk sudah mirip antd, sumber ikon belum dipilih. |
| Padding dan lebar kolom | selesai | `cellPaddingX`/`cellPaddingY` per Size. Lebar: `contentShare` (lihat bagian Lebar di bawah). |
| Body putih | selesai | Sel isi memakai `bg` agar terbaca di halaman gelap. |
| Garis pemisah baris | selesai, diuji di browser | Setiap sel (header dan body) punya garis bawah 1 px `border-secondary` di Play, lewat `bottomBorder` (display frame). Test: `table-divider.browser.test.mjs`. Export belum diuji. |
| Striped, checkbox, sticky header | belum | Lihat bagian Belum. |

## Lebar kolom (contentShare)

- Box yang bersifat `contentShare` (anatomy flag, disalin ke node sebagai `contentShare`) memberi tiap anak fill lebar isinya, lalu membagi ruang sisa rata.
- Dipakai di `cellsBox` milik Table Row. Sel dibuat fill dan dijaga dengan override saat sinkronisasi (`seedSlot`).
- Kanvas: `naturalOn` di midas.js, langkah pembagian fill. Play dan export: `flowSizing` di `layout.js`, `flex: 1 1 auto`.
- Tes: `table-content-share.test.js`; browser: `table-sort.browser.test.mjs`.

## Sort (Play)

- Sortable: `props.sortable` di Table, `propagate` ke `head` (Table Row) lalu ke `cells` (Table Cell). `syncPropagated` berjalan rekursif.
- Indikator: `sortBox` (frame) dengan dua icon `sortUp` dan `sortDown`. Ada di layer tree hanya saat Sortable on.
- Play: `applySort` (press.js) membaca `sort: { asc, desc }` dari press, menyalakan caret arah, dan mengurutkan baris badan dari teks DOM.
- Export: tidak ada state sort. Press `sort` tidak menghasilkan handler.

## Garis pemisah

- Sel memakai `strokeBottom: borderRow` (warna) dan `bottomBorder: borderWidthRow` (lebar, CSS `border-bottom-width`) di display root.
- `bottomBorder` adalah kunci display frame baru. Template yang memetakan keempat sisi sebagai band (Tab) tidak memakainya.
- Export: tidak diuji di browser; CSS-nya sama dengan Play.

## Belum

2. **Striped**: baris berselang-seling, butuh state berbasis indeks baris.
3. **Kolom checkbox** untuk memilih baris.
4. **Sticky header**: `position: sticky` di codegen dan Play.
5. **Size diteruskan ke sel (belum diuji di browser)**: `setFollowedModes` kini memanggil `followNestedModes` untuk setiap baris, sehingga Size Table sampai ke sel. Test: `table-size.browser.test.mjs`, belum dijalankan karena server dev di port 4000 tidak menjawab (lihat Tes).
6. **Export sort**: tidak ada state sort di export.
7. **Sumber ikon sort**: pilih Lucide atau Solar, ganti bentuk placeholder.
8. **Browser harness** kadang gagal di langkah impor (`#home-import`). Gunakan `MIDAS_STUDIO_PORT` dan pastikan tidak ada server lama di port itu.

## Tes

- builder-core: 3183 lulus (2026-12-08).
- studio: 9 gagal, sama dengan baseline sebelum perubahan Table (tidak terkait).
- browser: `table-sort.browser.test.mjs` lulus (layer tree on, off, on; Col; Plus; Play asc, desc, kembali ke urutan kanvas). `table-divider.browser.test.mjs` lulus (garis 1 px di semua sel).
