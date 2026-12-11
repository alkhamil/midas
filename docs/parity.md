# parity.md — Panduan Parity Midas

> Aturan: parity itu diukur pake angka dari script, bukan dinilai pake mata AI liat screenshot.
> AI boleh jadi operator yang jalanin script dan ngelaporin angka, bukan jadi juri yang bilang "kayaknya udah mirip".

## 1. Prinsip

1. **Angka, bukan mata.** Verdict lolos atau gagal datang dari script test, bukan dari penilaian visual AI.
2. **1 frame, 1 ID, 1 state.** Test parity selalu ngunci ke frame ID yang spesifik. AI tidak pernah disuruh nyari screenshot yang mirip.
3. **Fixture dulu, baru screenshot.** Background putih, DPR, font, ukuran viewport harus di-set di fixture, bukan diinget-inget AI tiap kali.
4. **Generate itu idempotent.** Kalo master sudah ada, Generate tidak bikin baru. Generate hanya bikin yang belum ada, atau update binding yang sudah ada.
5. **Gagal itu data, bukan opini.** Setiap kegagalan harus punya angka selisih, lokasi, dan frame ID, bukan kalimat "kayaknya beda dikit".

## 2. Apa yang TIDAK dipercaya lagi

| Cara lama | Kenapa gagal |
|---|---|
| AI liat 2 screenshot lalu bilang sama atau tidak | Mata AI tidak bisa bedain selisih 1px, 0.5% pixel, atau warna beda tipis. Hasilnya tebakan, kadang ngarang. |
| AI disuruh cari screenshot yang mau dibandingkan | Bisa salah ambil frame, salah state, salah file. |
| AI disuruh inget nambahin background putih | Background itu setting fixture, bukan checklist ingatan. Kalo lupa, hasilnya pasti beda karena canvas Midas transparan, Play putih. |
| AI disuruh Generate Design System tanpa cek dulu | Akan bikin duplikat master yang sudah ada 30 komponen. Generate harus cek dulu. |

## 3. Jenis parity yang dipakai

Parity Midas ada 4 lapis. Semua lapis harus lolos, tidak boleh cuma lolos 1 lapis lalu dianggap beres.

### 3.1 Token parity
Bandingin variabel yang dipakai canvas vs Play vs export.

- Nama variabel harus sama persis, misal `Button/bg`, `Motion/duration-base`.
- Nilai di mode yang sama harus sama. Light di canvas = Light di Play.
- Alias harus ke-resolve. Tidak boleh ada token yang unresolved lalu di-fallback diam-diam ke `bg`.
- Variabel motion harus dari koleksi global `Motion Duration` dan `Motion Easing`, bukan variabel per komponen.

Cek: jalankan resolver token, list token yang unresolved beserta alasannya: `dimension-unbound`, `collection-missing`, `no-mode-selected`, `mode-missing`, `no-variable`, `alias-missing`, `alias-cycle`, `type-mismatch`, `invalid-value`, `no-kind`.

### 3.2 Geometry parity
Bandingin ukuran dan posisi.

- Width, height, x, y, padding, gap, radius.
- Diukur dari layout engine dan computed style, bukan dari perkiraan visual.
- Harus diukur setelah font ke-load. Font belum ke-load adalah penyebab selisih yang paling sering dan paling menipu.

### 3.3 Style parity
Bandingin computed CSS di Play vs nilai canvas.

- Background, foreground, border, outline, shadow.
- Focus ring: `outline-color` harus transparan di rest, baru muncul di `focus-visible`. Tidak boleh ada ring permanen.
- Disabled: hanya `bg` dan `fg` yang ganti ke `bg-disabled` dan `fg-disabled`. Border tetap milik variant. Semua state hover, active, focus harus di-guard dengan `:not(:disabled)`.
- Motion: hanya properti di daftar ini yang boleh ditransisikan. Daftar ini adalah hasil keputusan 2026-12-11, setelah cek codegen, bukan tebakan.
  - Diizinkan tanpa syarat: `opacity`, `transform`, `background-color`, `border-color`, `outline-color`
  - Diizinkan dengan syarat, pengecualian eksplisit:
    - `box-shadow`: hanya untuk elevasi Card dan Modal, harus pakai token shadow, durasi `duration-base` atau `duration-slow`, easing `easing-out`. Dilarang untuk elemen lain.
    - `outline-offset`: hanya untuk focus ring Button dan Input, perubahan maks 2px, harus berpasangan dengan `outline-color`, durasi `duration-fast` atau `duration-base`.
    - `width`: hanya untuk handle Switch, karena handle itu elemen kecil yang tidak menggeser sibling. Ini utang, target migrasi ke `transform` di P2, tapi untuk sekarang diizinkan dan dicatat, bukan disembunyikan.
  - Dilarang: `height`, `top`, `left`, dan semua properti layout lain. Tiga pengecualian di atas tidak boleh dipakai sebagai alasan untuk nambah pengecualian baru tanpa keputusan tertulis.

### 3.4 Behavior parity
Bandingin perilaku, bukan cuma tampilan diam.

- Button: klik diblokir saat disabled atau loading. Klik normal muncul wave sebentar, bukan ring permanen.
- Input: focus ring di wrapper, bukan di inner input. Disabled mewarnai wrapper lewat `:has(:disabled)`.
- Modal: `closeOnEsc` jalan di Play dan export.
- Tabs: tab yang aktif ke-select, toggle exclusive jalan.
- Select, Dropdown, Popover: buka tutup, keyboard, focus trap sesuai spec.

## 4. Fixture parity: cara ngunci test biar tidak salah screenshot

Ini bagian yang selama ini bikin gagal. Fixture harus dibuat sekali dan dipakai ulang, bukan dibuat baru tiap test oleh AI.

### 4.1 Kunci frame
- Setiap test parity punya `fileId` dan `frameId` yang ditulis di test, bukan dicari.
- Nama frame ditulis eksplisit, misal `Parity/Button/Default`.
- Kalo frame ID tidak ketemu, test gagal dengan pesan `frame-missing`, bukan lanjut pake frame lain yang mirip.

### 4.2 Background putih wajib
- Frame parity selalu punya fill putih `#FFFFFF`.
- Canvas background di-set putih untuk test ini.
- Play background di-set putih.
- Alasan: canvas Midas transparan secara default. Kalo frame tidak putih, screenshot canvas vs Play pasti beda, dan AI akan mengira komponennya yang beda, padahal background-nya yang beda.

### 4.3 Lingkungan yang sama
- DPR: 1.
- Viewport: tetap, ditulis di test.
- Font: tunggu sampai font ke-load sebelum screenshot atau ukur. Jangan ukur saat font masih fallback.
- Mode: Light dulu. Dark dites terpisah, bukan dicampur dalam 1 screenshot.
- State: 1 test = 1 state. Default, hover, active, focus, disabled dites terpisah. Jangan bandingin screenshot default vs hover lalu bilang beda.

### 4.4 Template fixture
Setiap komponen yang dites parity harus punya fixture minimal:

```
File: parity-fixture
Frame: Parity/<NamaKomponen>/<State>
Isi: 1 instance master yang mau dites, tanpa elemen lain
Fill frame: #FFFFFF
Mode: Light
```

Tidak boleh ada elemen lain di frame yang sama yang bisa ikut keukur.

## 5. Toleransi

Parity tidak harus 0px di semua kasus, tapi toleransinya harus ditulis dan sama untuk semua orang. Keputusan 2026-12-11: yang berlaku adalah angka repo, bukan angka target di dokumen lama. Dokumen lama terlalu longgar di satu tempat dan terlalu ketat di tempat lain.

| Yang diukur | Lolos kalo | Gagal kalo | Keterangan |
|---|---|---|---|
| Geometry, strict parity: Button, Input, Alert | Selisih 0 sampai 0.5px | Selisih lebih dari 0.5px | Ini angka yang sudah dipakai repo dan sudah lolos di suite. Lebih ketat dari dokumen lama. |
| Geometry, general parity: komponen lain | Selisih 0 sampai 1px | Selisih lebih dari 1px | Untuk komponen yang belum strict, misal Card, Tabs. |
| Pixel share di screenshot perbandingan | Di bawah 0.5% | Di atas 0.5% | Ini share pixel yang beda, bukan threshold warna per pixel. |
| `DIFF_LIMIT` 0.08 di repo | Ini threshold warna per pixel, bukan share | Jangan dibaca sebagai 8% share | Jangan samakan dengan 0.5% di atas. Keduanya dipakai bersamaan: warna per pixel boleh beda sampai 0.08, tapi total pixel yang beda tidak boleh lebih dari 0.5% dari frame. |
| Stroke area dan paint | Di dalam 4%, kasus solid dan paint 0 sampai 1.1% | Di atas 4% | Residu rasterizer di AGENTS menjelaskan kenapa 0px tidak realistis untuk kasus ini. |
| Token | Semua token ke-resolve, tidak ada unresolved | Ada 1 token unresolved | Tidak ada toleransi untuk token. |
| Behavior | Semua event sesuai spec | Ada 1 event yang tidak jalan atau tidak diblokir saat disabled | Tidak ada toleransi untuk behavior. |

Kalo selisih masih di dalam toleransi, statusnya lolos. Kalo di luar toleransi, statusnya gagal, lengkap dengan angka selisihnya.

Contoh output yang benar:

```
Button / Default / Light
- canvas width: 120, Play width: 120, selisih: 0px, lolos
- canvas height: 32, Play height: 32, selisih: 0px, lolos
- pixel share: 0.1%, lolos
- token unresolved: 0, lolos
Status: LOLOS
```

Contoh output yang salah dan dilarang:

```
Button kayaknya udah mirip, cuma agak beda dikit.
Status: kayaknya lolos.
```

## 6. Generate Design System: aturan anti duplikat

Ini bukan parity, tapi ini yang bikin parity jadi susah: Generate yang bikin duplikat.

Aturan Generate:

1. **List dulu, baru bikin.** Sebelum Generate, list semua master yang sudah ada di file, beserta `templateId` dan binding-nya.
2. **Skip yang sudah ada.** Kalo master dengan `templateId` yang sama sudah ada, jangan bikin master baru. Cek binding-nya, update kalo perlu, lalu lanjut ke komponen berikutnya.
3. **Hanya bikin yang belum ada.** Generate hanya bikin master untuk `templateId` yang belum ada di list.
4. **1 transaksi, idempotent.** Generate base dari `base-snapshot.json` sudah idempotent. Generate komponen harus ikut idempotent: dijalanin 2 kali hasilnya sama, tidak nambah 30 master baru.
5. **Laporkan apa yang di-skip.** Output Generate harus nulis: mana yang dibuat baru, mana yang di-skip karena sudah ada, mana yang di-update binding-nya.

Kalo Generate tetap bikin duplikat, itu bug Generate, bukan bug parity. Jangan dibenerin dengan cara hapus manual lalu Generate lagi. Benerin logika cek-nya dulu.

## 7. Peran AI di parity

AI tidak dihapus, tapi posisinya diubah.

**AI boleh:**
- Jalanin script test parity yang sudah ada.
- Baca output script dan tampilkan dalam tabel selisih.
- Saranin fix berdasarkan angka selisih, misal selisih 1px di paddingX berarti token `paddingX` salah.
- Bikin fixture baru sesuai template di Bagian 4, kalo fixture belum ada.

**AI tidak boleh:**
- Menilai screenshot dengan mata lalu memutuskan lolos atau gagal.
- Mencari screenshot yang mau dibandingkan.
- Mengingat-ingat background putih. Background harus dari fixture.
- Generate Design System tanpa list master yang sudah ada dulu.
- Bilang "sudah mirip" tanpa angka.

Kalimat yang boleh dipakai AI:
> "Script bilang gagal, selisih width 2px, di frame Parity/Button/Default, token paddingX di Size middle 12 vs 14."

Kalimat yang dilarang dipakai AI:
> "Dari screenshot-nya kayaknya udah sama."

## 8. Workflow parity yang benar

1. **Siapkan fixture.** Pastikan frame parity ada, fill putih, frame ID ditulis di test.
2. **Jalankan script test.** Bukan buka screenshot manual. Script yang ngukur.
3. **Baca angka.** Cek tabel selisih, bukan liat gambar.
4. **Fix dari angka.** Kalo selisih di `paddingX`, fix token `paddingX`. Kalo token unresolved, fix binding. Jangan fix dengan cara geser manual di canvas.
5. **Run ulang.** Parity baru dianggap beres kalo script bilang lolos 2 kali berturut-turut, bukan sekali.
6. **Kunci.** Setelah lolos, jangan ubah master tanpa run ulang parity untuk komponen itu.

## 9. Checklist sebelum bilang "parity lolos"

- [ ] Frame ID terkunci dan tertulis di test, bukan hasil pencarian
- [ ] Frame fill putih `#FFFFFF`, canvas dan Play sama-sama putih
- [ ] DPR 1, viewport tetap, font sudah ke-load
- [ ] 1 test = 1 state, Light dan Dark dites terpisah
- [ ] Token parity: 0 unresolved
- [ ] Geometry parity: strict 0 sampai 0.5px untuk Button, Input, Alert, general 0 sampai 1px untuk yang lain
- [ ] Pixel share: di bawah 0.5%, `DIFF_LIMIT` 0.08 dibaca sebagai threshold warna per pixel, bukan share
- [ ] Behavior parity: event sesuai spec, disabled memblokir
- [ ] Motion: hanya properti yang diizinkan yang ditransisikan, ada `@media (prefers-reduced-motion: reduce)` yang mematikan transisi
- [ ] Generate: tidak ada master duplikat, yang sudah ada di-skip dan dilaporkan

Kalo ada 1 checklist yang belum centang, statusnya bukan lolos, statusnya belum selesai.

## 10. Kalo gagal, apa yang dilakukan

1. Tulis frame ID, state, dan mode yang gagal.
2. Tulis angka selisihnya, misal width selisih 2px, token mana yang unresolved.
3. Fix di sumbernya: token, binding, atau schema template. Jangan fix di hasil screenshot.
4. Run ulang test yang sama, bukan test lain.
5. Jangan ganti fixture di tengah jalan untuk bikin angka jadi bagus. Kalo fixture diganti, test harus diulang dari awal.

---

**Ringkasan 1 kalimat:** Percaya angka dari script, bukan mata AI. AI yang jalanin script, script yang mutusin lolos atau gagal.
