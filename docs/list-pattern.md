# Pola daftar (list pattern): catatan konsep

Status: Langkah 1 (konsep) selesai. Langkah 2 dibangun: `count` (slot), `currentOf` (slot) dan `index` (prop teks) di skema, validator, `box-count.js` (`countPlan`, `isCurrentIndex`), dan `syncCount` di midas.js. Pagination memakai box `pages` dengan Pagination Item; Breadcrumb tanpa perubahan engine. Belum dicek di browser pane. Acuan: `docs/fase-1-gaps.md`, `docs/slots.md`, `docs/behavior-spec.md`.

Perubahan dari konsep: Pagination kehilangan `position` (Start, Mid, End) dan dimming ujung (`atStart`, `atEnd`) karena keduanya bergantung pada posisi; elipsis belum dibuat. Item diberi teks dari indeks lewat sync, jadi edit teks item di canvas ditimpa sync berikutnya (belum ditolak).

## 1. Yang sudah ada di engine

| Mekanisme | Di mana | Dipakai oleh |
|---|---|---|
| Box slot: kotak berisi instance, `box`, `seed`, `start`, `min` | `templates/*`, `slot-list.js` | List, Radio Group, Breadcrumb, Tabs, Table |
| Plus dan minus (`slot-add`, `slot-remove`), minus berhenti di `min` | `midas.js` (`seedSlot`), `behaviorPanel.js` (`addableRows`) | Semua box slot di atas |
| `propagate`: prop pemilik disalin ke tiap item (`syncPropagated`) | `midas.js` | Tabs (Type, Indicator), Table Row (Header) |
| `exclusive` toggle: satu item aktif, saudara yang lain mati (canvas dan Play) | `selection.js` (`exclusiveRivals`, `turnsExclusiveOn`), `display.js` | Radio, Radio Group, Tabs |
| `current`: item terakhir aktif, yang lain mati | `syncBetween` / `syncSelected` | Breadcrumb |
| `selected`: item pertama terpilih bila tidak ada | `selectedAtStart` | Tabs |
| Pemisah antar item (`between`, `separator`) dibuat ulang oleh sync | `box-between.js` (`betweenPlan`), `syncSeparators` | List, Breadcrumb |
| Truncation dengan dropdown (`overflow`) | `box-between.js`, Play | Breadcrumb |
| Href per item (`hrefUnless`) | `display.js`, codegen | Breadcrumb |

Yang tidak ada:
- Jumlah item ditentukan oleh prop angka. Sekarang jumlah item hanya berubah lewat Plus dan minus.
- Item yang teksnya diturunkan dari posisinya (1, 2, 3 ...). Teks item selalu dari prop itu sendiri.
- Item aktif ditentukan oleh nilai prop (mis. halaman 3), bukan oleh item terakhir atau item pertama.
- Prop daftar (`options`) berisi nilai dan label. Keputusan user 2026-11-26 menolaknya untuk Radio Group, jadi tidak dibuat.

Catatan: `repeat` (keputusan 7 di `slots.md`) sudah tidak ada. List memakai box dan dua item awal; tidak ada prop hitung yang mengulang satu item.

## 2. Kebutuhan tiap konsumen

| Konsumen | Kebutuhan | Sudah cukup? |
|---|---|---|
| Pagination | Tombol halaman dari `total / pageSize`; halaman aktif (exclusive); prev dan next; elipsis | Belum: butuh jumlah dari prop angka, teks per indeks, aktif dari nilai prop, elipsis |
| Breadcrumb | Jumlah item berubah, href per item, pemisah | Ya, sudah dibuat (Plus, `current`, `between`, `hrefUnless`). Tidak perlu tambahan |
| Table | Kolom x baris | Sebagian: baris lewat Plus, kolom lewat Col. Tidak butuh pola ini |
| Select, MultiSelect | Opsi (label dan nilai), nilai tunggal atau banyak | Belum. Opsi lewat box Select Option (seperti Radio Group), bukan prop daftar. Tunggal = `exclusive`. Banyak = toggle biasa per item. Dropdown menunggu overlay Fase 2 |
| Tabs | Item, halaman aktif | Ya, sudah (`exclusive`, `selected`, `propagate`) |

Kesimpulan: yang kurang untuk Pagination hanya tiga hal. Tidak ada yang lain yang perlu dibangun untuk pola ini sekarang.

## 3. Tambahan minimal yang diusulkan

Tiga tambahan generik, tanpa kode per komponen. Semuanya data di skema, validasi di `validate-schema.js`.

1. **Box dengan jumlah dari prop (`count`).** Di slot box: `count: { prop: '<nama prop angka>' }`. Prop itu angka bulat 0 atau lebih (dijepit seperti `repeatCount` dulu). Sync menambah instance dari `seed` sampai jumlahnya sama, dan menghapus dari ujung. Plus dan minus dinonaktifkan untuk box ini (jumlah dikendalikan prop).
2. **Teks item dari indeks (`index`).** Prop teks item bisa bertanda `index: true`: teks = indeks 1-based dari item di box. Nilainya tidak disimpan di file. Sync menulisnya ke layer teks tiap item saat jumlah atau urutan berubah.
3. **Item aktif dari nilai prop (`current` dengan prop).** `current` sekarang menunjuk item terakhir. Tambahan: `current: { prop: '<nama>' }` berarti item aktif = item yang indeksnya sama dengan nilai prop. Dipakai bersama aturan `exclusive` yang sudah ada.

Fungsi murni (builder-core, diuji): `countPlan(current, wanted)` (tambah atau hapus dari ujung), `pageItemsPlan(total, page)` (elipsis: pola seperti `betweenPlan`).

## 4. Dari mana isi item datang

- **Layer di canvas**: sumber kebenaran. Setiap item yang ada di box adalah layer canvas, dibuat sync saat jumlah berubah. Tidak ada layer tersembunyi: item yang tidak dipakai dihapus, bukan disembunyikan.
- **Prop**: `count` dan nilai `current` disimpan di prop instance. Teks item `index` tidak disimpan.
- **Tulis balik dari canvas**: edit teks item bertanda `index` ditolak (teksnya turunan). Edit teks item biasa menulis ke propnya sendiri, seperti Breadcrumb sekarang.
- **Play**: membaca layer canvas (box, item, teks) dan atribut dari prop. Tidak ada logika daftar di Play.
- **Export**: membaca hasil sync yang sama. `count` menjadi jumlah item di JSX lewat data yang sudah diturunkan dari canvas; tidak ada loop di export. Ini sama dengan cara Breadcrumb diekspor.

## 5. Keputusan yang bertabrakan dengan dokumen lain

1. **Radio Group**: `docs/fase-1-gaps.md` baris 20 masih merencanakan `options` data-driven untuk Radio Group. Itu bertentangan dengan keputusan user 2026-11-26 (satu nilai dari Radio yang eksklusif, bukan daftar opsi). **Usulan: keputusan user tetap; baris itu diubah saat Langkah 2 selesai.** Pola ini tidak mengubah Radio Group.
2. **Canvas menampilkan semua item.** Keputusan 4 dan 7 di `slots.md` (List): canvas menggambar item sekali, copy hanya di Play dan export. Pola ini membalik itu untuk box dengan `count`: Pagination harus menampilkan N tombol di canvas, karena canvas adalah sumber kebenaran dan tidak ada layer tersembunyi. **Usulan: List tetap seperti sekarang (box dengan dua item, tanpa `count`), jadi keputusan 4 dan 7 tetap berlaku untuk List. Box dengan `count` hanya dipakai Pagination.** Perlu konfirmasi user.
3. **Pagination lama** (teks halaman, tanpa tombol): berubah menjadi tombol. Itu sesuai spec, bukan keputusan baru.

## 6. Di luar cakupan (sekarang)

- Dropdown opsi Select dan elipsis Pagination yang bisa dibuka (overlay). Menunggu Fase 2.
- Opsi data-driven (`options`, `value`) untuk Radio Group, Select, atau MultiSelect.
- Ukuran pagination (size changer) dan jump-to-page. Butuh Select.
- Tabel dengan kolom berbasis data.
- Sort, seleksi baris, dan striped pada Table.
- Kolom dan nilai dari sumber luar (API).

## 7. Untuk Langkah 2

Urutan yang saya usulkan, setiap langkah dengan tes unit dulu:

1. Tiga tambahan di skema dan validator (`count`, `index`, `current` dengan prop), dengan tes validator negatif.
2. `countPlan` dan `pageItemsPlan` murni di builder-core, dengan tes.
3. Sync di studio (`midas.js`) untuk `count` dan `index`. Belum dicek di browser.
4. Pagination: template dengan box `pages`, prop `total`, `pageSize`, `page`, dan item `index`. Canvas menampilkan tombol prev, halaman, elipsis, dan next.
5. Breadcrumb: tidak berubah di engine; hanya cek href per item tetap benar di Play dan export.
6. Parity browser untuk Pagination dan Breadcrumb saja.

Yang masih dibutuhkan Table dan Select dari engine sebelum mulai: Table tidak butuh `count` (barisnya Plus); Select butuh overlay (Fase 2) untuk dropdown, dan keputusan opsi = box Select Option (tidak perlu prop daftar).

Tidak ada kode yang ditulis di langkah ini.

## 8. Hasil verifikasi Pagination (2026-12-04, langkah 2c)

- **Master di Design System**: `syncCount` dijalankan setelah semua master selesai, di `buildDesignSystemPage`, hanya untuk master yang punya slot `count`. Sebabnya gagal sebelumnya: item master Pagination Item belum berbinding saat Pagination dibentuk, dan backstop menolak ("its master has no behavior binding"). Pesan "Table Row" hanya tampil karena toast notice menimpa pesan backstop. Generate Design System sekarang lulus. Tes: `pagination.browser.test.mjs`.
- **Canvas dan Play**: lulus untuk `pageCount` 5, 9, 3, `page` 2, dan `page` 7; labels 1-based; tidak ada layer sisa; master berisi 5 tombol. Instance yang dikembalikan ke default master sama dengan master. Tidak ada tes perubahan `pageCount` pada master, karena panel Behavior master tidak punya field instance.
- **Export**: gagal di kenyataan. Export Pagination memuat `pageCount` dan `page` sebagai prop bertipe, tapi tidak dipakai di badan komponen. Box `pagesBox` hanya merender `children`, jadi tidak ada tombol halaman, tidak ada label, dan tidak ada item aktif. Pemakai harus mengirim item sendiri. Ini gap, belum diperbaiki.
- **Perbaikan codegen**: ikon yang selalu tampil dulu menghasilkan `{ && <span>}`, yang tidak valid JSX. Sekarang span dicetak tanpa kondisi. Export Pagination sekarang lolos esbuild.
- **Breadcrumb browser test** (langkah 2d, diperbaiki di tes): gagal di baseline karena tes memakai `.play-overlay .antd-breadcrumb-item` tanpa scope, sehingga mengambil item dari demo Design System yang berada di luar layar, dan mengharapkan tiga link padahal Play menaruh yang tersembunyi di dropdown. Sekarang di-scope ke instance dan hover dipaksa lewat CDP. Tidak ada perubahan di engine Breadcrumb.
- **Item teks**: masih bisa diedit di canvas, dan akan ditimpa sync berikutnya. Belum ditolak.
- Studio unit: 362 lulus, 8 gagal, sama dengan baseline.

## 9. Pagination dengan jendela halaman (2026-12-04)

- `count` dengan `window: { page }`: box menampung paling banyak 7 item (`box-window.js`, `WINDOW_MAX`). Aturan: N <= 7 semua halaman; halaman <= 4: 1 2 3 4 5 … N; halaman >= N-3: 1 … N-4 … N; lainnya: 1 … p-1 p p+1 … N. Halaman dijepit ke [1, N].
- Item dengan elipsis adalah Pagination Item yang `disabled` (tanpa hover, tanpa klik). Item tetap ada: jumlahnya tidak berubah saat halaman berubah.
- Sync (`syncCount`, juga untuk master di Design System) menulis `label`, `disabled`, dan `active` tiap item. Tidak ada `index` atau `currentOf` lagi (dihapus).
- Play: box membawa `data-window-*`; klik angka menulis halaman baru ke atribut box dan menghitung ulang label, aktif, dan disabled (`prototype/window.js`). Halaman di Play tidak ditulis balik ke canvas.
- Export tetap ditunda (lihat bagian 8).
- Tes: `box-window.test.js`, `window-pick.test.js`, `pagination.browser.test.mjs` (N=100 pada halaman 1, 50, 100; klik angka 97 dari halaman 100; klik elipsis tidak berpengaruh).


## 10. Select (2026-12-04, Part 2)

- Dibangun: `antd-select` (pemicu dan daftar) dan `antd-select-option` (satu opsi: toggle `active` yang eksklusif). Daftar opsi = box slot dengan Plus, dua opsi di awal, opsi pertama terpilih.
- Teks pemicu = label opsi terpilih. Satu field skema generik, `mirror: 'triggerText'` (`validate-schema.js`, perlu `selected`): sync studio menulisnya dari layer label opsi terpilih (`syncMirror`), dan Play menulis ulang saat klik (`prototype/mirror.js`, `data-mirror-label` pada box, `data-mirror-to` pada teks). Teks pemicu bukan prop; `ownedFieldsOf` membuatnya milik instance, karena salinan master akan menimpanya.
- Tidak dibuat: dropdown (daftar selalu digambar di canvas, tanpa keadaan buka dan tutup, menunggu overlay Fase 2), export (pemicu ditulis literal "Option" di JSX), MultiSelect.
- Tes: `select.test.js` (skema, validasi `mirror`, `applyMirror`), `select.browser.test.mjs` (pilih di canvas, klik di Play, pemicu ikut).
