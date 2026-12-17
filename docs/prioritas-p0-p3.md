# prioritas-p0-p1-p2-p3.md — Prioritas Build Midas Design System

> P0, P1, P2, P3 itu bukan label penting atau tidak penting.
> Itu urutan bangun biar Generate Design System bisa 1 klik, tidak macet di tengah, dan tidak bikin duplikat.
> Ant Design tidak punya label ini. Ini prioritas Midas.

## 1. Cara nilai: 4 sumbu

Satu komponen naik atau turun prioritas dinilai pake 4 sumbu ini, bukan 1 sumbu.

### 1.1 Frekuensi
Seberapa sering komponen itu ada di halaman beneran, misal halaman bank, CMS, dashboard.

- Tiap halaman ada: nilai tinggi
- Sering tapi tidak tiap halaman: nilai menengah
- Jarang atau khusus: nilai rendah

### 1.2 Ketergantungan
Siapa yang nungguin siapa.

- Kalo banyak komponen lain nungguin dia, dia harus duluan.
- Kalo dia nungguin komponen lain, dia tidak bisa duluan.
- Contoh: DatePicker nungguin Input + Popover + Button, jadi DatePicker tidak bisa sebelum ketiganya beres.

### 1.3 Statis vs perilaku
Ini yang nentuin cepat atau lama.

- **Statis:** bisa dari desain saja. Button, Badge, Card, Avatar, Alert, EmptyState, Divider, ListItem, tampilan Table, Skeleton.
- **Berperilaku:** butuh logika tulisan tangan. Select, MultiSelect, DatePicker, Dialog, Drawer, Popover, DropdownMenu, Tabs, Accordion, Tooltip, Toast, Combobox. Butuh buka tutup, keyboard, focus trap, posisi overlay, controlled state.

Statis dibikin duluan di dalam level yang sama, buat validasi Generate jalan. Baru perilaku yang berat.

### 1.4 Cakupan
Satu level harus cukup buat ngetes end to end, tapi tidak kebanyakan sampai Generate lama dan susah debug.

- Kalo level terlalu kecil, DS bolong, Play tidak bisa dites 1 halaman penuh.
- Kalo level terlalu besar, 1 template gagal, semua berhenti.

## 2. Ringkasan level

| Level | Nama | Fungsi | Kalo belum beres |
|---|---|---|---|
| P0 | Foundations | Semua komponen nungguin ini | Generate tidak bisa jalan |
| P1 | Inti | Bisa bikin 1 halaman penuh: login, list, detail, form, konfirmasi, navigasi | DS bolong, Play tidak bisa dites end to end |
| P2 | Umum | Perilaku menengah, overlay, perluasan form | Halaman bisa jalan, tapi interaksi belum lengkap |
| P3 | Nanti | Jarang, khusus, kompleks, butuh lib luar | Halaman tetap jalan, cuma fitur khusus belum ada |

## 3. P0 — Foundations

P0 itu bukan komponen. P0 itu variabel dan aturan dasar yang dipakai semua komponen.

Kalo P0 belum beres, jangan Generate P1. Hasilnya pasti drift, tiap komponen ngarang nilainya sendiri.

Status (2026-12-14): P0 ditutup. Spacing, Radius, Border, Shadow, dan Icon Size cukup sebagai variabel (keputusan user), tidak perlu koleksi terpisah. Motion 6 variabel ada dan dipakai Button dan Dialog; Dialog di canvas dan Play, serta export Input, Button, dan Dialog, lolos parity browser (4 tes).

### 3.1 Koleksi yang wajib ada di P0

| Koleksi | Isi | Catatan |
|---|---|---|
| Warna Primitif | Nilai mentah, misal `#1F4FE0`, `#FFFFFF`, `#000000` | Tidak boleh alias ke komponen |
| Warna Semantik | Alias ke primitif pake nama Ant Design, misal `colorPrimary`, `colorError`, `colorBg` | Ini yang dipakai komponen |
| Tipografi | Font family, font size, line height berpasangan, weight | Line height selalu px yang berpasangan dengan font size, bukan rasio |
| Spacing | Skala spacing, misal 4, 8, 12, 16, 24, 32 | Dipakai padding, gap, margin |
| Radius | Skala radius | Dipakai semua komponen |
| Border | Border width, border style dasar | 1px untuk semua komponen, sesuai Ant Design |
| Z-index | Lapisan overlay | Modal di atas Drawer, Drawer di atas Popover, dst |
| Shadow | Shadow per level | Jangan bikin shadow per komponen |
| Icon Size | Ukuran ikon per Size | Ikon ngikut Size komponen |
| Motion Duration | Lihat 3.2 | Baru naik dari P3 ke P0 |
| Motion Easing | Lihat 3.2 | Baru naik dari P3 ke P0 |

### 3.2 Motion di P0

Dulu motion ditaro di P3. Itu yang bikin Midas sekarang tidak punya variabel motion, dan Generate ngasilin DS yang diam seperti WDS lama.

Motion naik ke P0 karena motion itu global. Kalo Generate dulu tanpa motion, tiap komponen bakal ngarang durasinya sendiri, dan benerinnya harus edit 1-1 semua master.

Bentuknya 2 koleksi global, bukan per komponen. Jangan bikin `Button/duration` atau `Modal/duration`.

**Koleksi: Motion Duration**

| Variable | Nilai | Dipake buat |
|---|---|---|
| `duration-fast` | `100` | Checkbox check, Badge dot, Switch knob |
| `duration-base` | `200` | Button hover, pressed, Input focus, Tabs ink bar, Table row hover, Select option |
| `duration-slow` | `300` | Modal, Drawer, Toast masuk keluar, Dropdown |

**Koleksi: Motion Easing**

| Variable | Nilai | Dipake buat |
|---|---|---|
| `easing-out` | `cubic-bezier(0.215, 0.61, 0.355, 1)` | Hampir semua feedback, default |
| `easing-in-out` | `cubic-bezier(0.645, 0.045, 0.355, 1)` | Modal, Drawer, yang masuk keluar |
| `easing-linear` | `linear` | Spinner putar, progress |

Total 6 variabel. Jangan ditambah dulu.

Nama CSS:

- `--motion-duration-fast`, `--motion-duration-base`, `--motion-duration-slow`
- `--motion-easing-out`, `--motion-easing-in-out`, `--motion-easing-linear`

Mode Light dan Dark isinya sama persis. Motion tidak berubah karena tema.

Aturan pakai di template:

- Yang boleh ditransisikan hanya `opacity`, `transform`, `background-color`, `border-color`, `outline-color`.
- Dilarang animasiin `width`, `height`, `top`, `left`.
- Motion tidak digambar di canvas. Canvas hanya gambar bg dan border. Motion hanya hidup di Play dan export.
- Wajib ada di export:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
    animation: none !important;
  }
}
```

Contoh pakai di codegen:

```css
.button {
  transition: background-color var(--motion-duration-base) var(--motion-easing-out),
              border-color var(--motion-duration-base) var(--motion-easing-out);
}

.modal {
  transition: opacity var(--motion-duration-slow) var(--motion-easing-out),
              transform var(--motion-duration-slow) var(--motion-easing-in-out);
}
```

Urutan tambahin motion:

1. Masukin 6 variabel ke `base-snapshot.json`, biar Generate base bikin otomatis dalam 1 transaksi idempotent. Jangan bikin manual 1-1 tiap file baru.
2. Tambahin tokenKind baru: `duration` dan `easing`. Kalo tidak ada, Diagnostics akan bilang `no-kind`.
3. Buktiin di Button + Modal dulu. Kalo 2 itu jalan di Play dan export dan parity lolos, baru tempel ke template lain.
4. Baru jalanin Generate P1.

### 3.3 Aturan P0

- P0 harus 100 persen beres sebelum P1.
- P0 tidak boleh punya dependensi ke komponen. Komponen yang depend ke P0, bukan sebaliknya.
- Nilai P0 tidak boleh diubah di tengah P1 tanpa run ulang parity semua komponen P1 yang sudah lolos.

## 4. P1 — Inti, dibuat dulu

P1 itu minimal tapi lengkap. Dengan P1 saja, lo sudah bisa bikin:

Login, List, Detail, Form, Konfirmasi, Navigasi.

Kalo P1 kurang dari itu, DS bolong. Kalo P1 kebanyakan, Generate lama dan susah debug.

### 4.1 Daftar P1

Urutan di dalam P1 juga penting: statis dulu, baru perilaku, baru yang kompleks tapi wajib.

**Batch P1-A: Statis, fondasi visual**

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Button | Dipakai di semua halaman, ditungguin hampir semua komponen lain | P0 |
| Badge / Tag | Status, label, count, ada di tiap list dan detail | P0 |
| Card | Wadah detail, dashboard, list | P0, Button |
| Alert | Feedback error, warning, success, info | P0 |
| Avatar | List user, header, komentar | P0 |
| Divider | Pemisah section, list | P0 |
| Typography: Text, Title, Paragraph, Link | Semua teks di semua halaman | P0 |
| EmptyState | List kosong, search kosong | P0, Button |
| Skeleton | Loading list dan detail | P0 |
| Spin | Loading inline dan halaman | P0, Motion P0 |

**Batch P1-B: Form inti**

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Input | Semua form butuh Input | P0, Button untuk clear dan count |
| Checkbox | Form, filter, Table selection | P0 |
| Radio | Form pilihan 1 | P0 |
| Switch | Form on off, settings | P0 |
| Select | Form pilihan, filter, Table filter | P0, Input, Popover, Button |
| FormItem | Wadah label, error, help untuk semua Input | P0, Input, Select |

**Batch P1-C: Struktur dan list, wajib tapi berat**

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Table | Halaman bank tanpa Table tidak jalan, walau kompleks tetap P1 | P0, Button, Checkbox, Badge, Pagination, Input |
| Pagination | Pasangan Table, list panjang | P0, Button |
| Tabs | Detail, settings, list tab | P0, Button |
| Modal / Dialog | Konfirmasi, form kecil, detail | P0, Button, Motion P0 |
| Menu / SideNavbar | Navigasi utama | P0 |
| Breadcrumb | Navigasi detail | P0 |
| Layout | Kerangka halaman: header, sider, content, footer | P0, Menu |
| DropdownMenu | Aksi di Table row, header, Card | P0, Button |

**Batch P1-D: Overlay kecil, diserap dari Modula (2026-12-13)**

Modula (`modula.rrgroup46.my.id`) akan membuat modul CMS dari design system Midas lewat API, jadi komponen WDS yang belum ada di Midas diserap ke Midas, bukan dibuat dua kali. Strukturnya dan prop-nya dari halaman Modula; nilainya tetap dari variabel Midas (Primitives, Semantic), tidak disalin dari token WDS. Tiga komponen ini naik dari P2 ke P1 karena CMS (form, filter, aksi di Table) memakainya tiap halaman.

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Tooltip | Hint di icon button, header Table, field form | P0 |
| Popover | Info tambahan dan filter kecil di Table Toolbar | P0, Button, Motion P0 |
| Drawer | Form tambah/ubah dan filter CMS di samping Table | P0, Button, Motion P0 |

Status (2026-12-13): template dan tes unit ada, browser parity belum. Tooltip: trigger (slot isi, Button di awal) dan bubble (teks, ikon depan, Size) yang tampil saat pointer atau fokus ada di root dan hilang saat keluar atau Escape; placement (atas, bawah, kiri, kanan, empat sudut, auto) adalah prop; jarak ke trigger memakai gap root, panah adalah kotak diputar dari fill bubble (stylesheet saja), dan kotak digeser kembali ke dalam jendela (`auto` memilih sisi yang lega). Popover: trigger Button dan panel (judul, deskripsi, slot isi, aksi) lewat popup generik Dropdown Menu, dengan prop placement yang sama. Drawer: statis seperti Dialog (prop Width small 320, medium 400, large 480, slide dari kanan, tutup lewat ikon atau Escape; buka, backdrop dan klik di luar milik overlay Prototype).

**Batch P1-E: Navigasi dan pilihan kecil, diserap dari Modula (2026-12-13)**

Naik dari P2 ke P1 dengan alasan yang sama dengan P1-D: CMS memakainya tiap modul (filter tampilan, form bertahap, bagian detail yang bisa dilipat).

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Segmented (+ Segment) | Ganti tampilan, filter kecil di atas Table | P0 |
| Accordion (+ Accordion Item) | Bagian detail dan FAQ yang bisa dilipat | P0 |
| Stepper (+ Step) | Form bertahap, wizard modul | P0 |

Status (2026-12-13): template dan tes unit ada, browser parity belum. Segmented: trek berisi Segment (eksklusif, satu terpilih), Full width membuat tiap Segment berbagi lebar. Accordion: item dengan header (chevron di akhir atau awal, ikon depan), isi dalam satu kotak yang membuka di tempat (popup `flow`: tampil hanya saat item terbuka di Play dan export, canvas menggambarnya selalu), Appearance box atau underline, chevron berputar saat terbuka, Default open dan Single open (Play saja; export menyimpan state tiap item sendiri). Stepper: Step dengan angka atau centang, status upcoming, current, completed, error (warna indikator dan konektor), konektor ke step berikutnya (matikan di step terakhir), orientasi horizontal atau vertikal, badge status (instance Badge), dan `current` sebagai indeks yang mengatur status tiap step menurut tempatnya (step error tetap error; indeks negatif membiarkan status manual).

**Batch P1-F: Input tanggal, waktu, dan nilai, diserap dari Modula (2026-12-13)**

Naik dari P2 dan P3 ke P1 dengan alasan P1-D: filter tanggal, form jadwal, dan isian nilai dipakai tiap modul CMS. Calendar di sini adalah panel pemilih tanggal Modula, bukan kalender jadwal penuh (itu tetap P3).

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Rating (+ Rating Star) | Isian nilai dan tampilan skor | P0 |
| Slider | Isian rentang dan ambang | P0 |
| Calendar (+ Calendar Row, Day Cell) | Panel tanggal untuk Date Picker dan filter | P0 |
| Time Panel (+ Time Option) | Panel jam untuk Time Picker dan Date Picker | P0, Button |
| Date Picker | Isian tanggal, rentang tanggal, dan tanggal dengan jam | P0, Calendar, Time Panel |
| Time Picker | Isian jam | P0, Time Panel |
| Textarea | Sudah ada: Input dengan Kind textarea (rows, auto size, resize, max length, count, status, read only); hint dan error milik FormItem | P0 |

Status (2026-12-13, keputusan user untuk lebar persen: rasio di sync): template dan tes unit ada, browser parity belum.
- Rating: `max` bintang (kotak berhitung), `value` bintang pertama terisi (`fillBy`); di Play klik bintang mengisi sampai bintang itu (bintang terisi terakhir mengosongkan), pointer di atas bintang menampilkan pratinjau, kecuali Read only. Export menggambar nilainya saja.
- Slider: rel, bagian terisi dan thumb; Range menambah ruang awal dan thumb pertama. Lebar bagian terisi ditulis sebagai px oleh sync (`ratio`, rel dikurangi ruang thumb) dan sebagai persen oleh export; rel yang diubah designer diikuti pada commit berikutnya (sync komponen menulis ulang tiap instance). Prop Step; di Play menggeser rel mengatur nilai dalam kelipatan Step (Range menggerakkan thumb yang lebih dekat), panah, Page Up dan Down, Home dan End menggerakkan nilai, Shift menggerakkan thumb pertama (`slider-play.js`). Export menggambar nilainya saja.
- Calendar: tampilan date (6 minggu), month, year; judul dan tiap sel ditulis dari tanggal (`calendar-grid.js`); Min, Max, hari ini, rentang (Value dan Value end, hari di antaranya in range, Max range days). Di Play panah menggeser bulan, judul mengganti tampilan, bulan atau tahun yang dipilih turun satu tampilan, rentang dipilih dengan dua klik. Keyboard di Play: panah, Page Up dan Down, Home dan End menggerakkan sel yang difokus dan membawa tampilan, Enter atau Spasi memilihnya (sel punya cincin fokus). Export menggambar tanggal dari prop dan melaporkan panah dan judul lewat `onCalendar('prev' | 'next' | 'view')`.
- Time Panel: kolom jam, menit, detik berisi Time Option bernomor (00 sampai 23 dan 59), tinggi kolom tetap dan dapat digulir; Now dan OK; di Play pilihan menulis `HH:mm:ss` ke field, kolom digulir ke pilihannya saat dibuka atau Now, Now memilih jam sekarang, OK menutup.
- Date Picker dan Time Picker: trigger (teks, ikon) yang membuka popup berisi Calendar atau Time Panel; tanggal, rentang ("a – b") dan jam ditulis ke teks trigger di Play, Time Panel di sebelah Calendar menambah jam (showTime). Status default | error, Appearance box | underline (underline hanya sisi bawah, tanpa radius dan fill), tombol clear (Clearable; mengosongkan tanggal, jam, dan pilihan kalender, placeholder kembali; export melaporkan `onClear`), Disabled, Read only. Belum: Min dan Max pada picker (milik Calendar), label dan hint (milik FormItem).

**Batch P1-H: Layout dan navigasi WDS, diserap dari Modula (2026-12-15)**

Keputusan user: PageHeader, SectionHeader, SideNavbar, FileUpload, TableToolbar, Table, Profile, NavItem, ChipInput dibuat atau diperbaiki mengikuti halaman Modula (struktur dan prop dari Modula, nilai dari variabel Midas, animasi, wave, dan fokus dari antd). Header (`antd-header`) diganti PageHeader. Tab mendapat slot badge. Tema Light | Dark adalah mode koleksi Semantic yang dipilih lewat baris Mode di tab Behavior untuk semua komponen. NavItem mendapat Variant `text | solid` seperti Button (bukan Appearance); latar SideNavbar gelap memakai `brand-active`, tanpa role baru.

Status (2026-12-15): baris Mode (Play dan canvas lewat mode node; export belum), dan Variant NavItem sudah ada. Belum: PageHeader (menggantikan Header, Layout, tes dan registry ikut), SectionHeader, badge di Tab, Profile, SideNavbar, FileUpload (+ File Card), TableToolbar (Filter, Drawer, state filtered), Table (header putih/abu, hover dan selected, kolom checkbox, loading, view kosong/error, kolom aksi, sticky), ChipInput, CellValue. Dari Modula yang belum ada dan masuk P2: OtpInput, PinInput, QuantitySelector, CompactSelect, ActivityFeed, MiniTable, StatCard, FilterBar; P3: Chart, Leaderboard, GoalCard.

**Batch P1-G: Progress, Timeline, Tree, diserap dari Modula (2026-12-13)**

Naik dari P2 dengan alasan P1-D: bilah kemajuan, riwayat aktivitas, dan hirarki dipakai di modul CMS.

| Komponen | Kenapa P1 | Tergantung ke |
|---|---|---|
| Progress | Kemajuan form, unggah, status proses | P0 |
| Timeline (+ Timeline Item) | Riwayat dan aktivitas | P0 |
| Tree (+ Tree Node) | Hirarki, struktur organisasi | P0, Checkbox |

Status (2026-12-13): template dan tes unit ada (`batch4.test.js`), browser parity belum. Progress: rel dengan bagian terisi selebar bagian dari nilainya (`ratio` Slider tanpa thumb: `thumb` opsional, seluruh rel adalah ruangnya), Status normal | success | error mewarnai isi, Size tinggi rel; tanpa teks info. Timeline: kolom Timeline Item (tiga di awal, Plus menambah), tiap item titik berwarna (Color default | success | error), konektor ke item berikutnya (matikan di item terakhir), judul dan deskripsi. Tree: kolom Tree Node (empat di awal, yang pertama terpilih, eksklusif), Level l1 sampai l4 menggeser baris (indent), chevron saat punya anak. Belum: Tree tidak melipat (turunan adalah baris di bawahnya), tidak ada checkbox di node, kolom Progress tidak punya teks persen atau tipe lingkaran.

### 4.1a Status parity P1 (2026-12-16)

Parity dijalankan per file (`MIDAS_STUDIO_PORT=5180 npm run test:browser -- test/browser/<file>`; port 5174 dipakai proses VibeDesign), komponen dibangun lewat `templateAlone` dengan frame sendiri (`frameComponent`), bukan Generate Design System (AGENTS.md).

| Komponen | Status | Catatan |
|---|---|---|
| Toast | Lulus (commit dc115e6c) | Deskripsi mengisi kolom; xl sama dengan Play |
| Card | Lulus (b9745bc0) | |
| Menu dan Nav Item | Lulus (cfbb22dd) | |
| Skeleton | Lulus (8701c68a) | |
| Alert | Lulus (37d00fc3) | Gap deskripsi masuk `STATE_PROPS`; outline dari kotak root |
| Icon Default | Lulus (f95b77f5) | Tes Generate Design System tetap `createFromPanel` |
| Icon States (Button) | Lulus (ae7bd759) | Frame tanpa `opacity` membuat kanvas NaN; teks 4% |
| Tabs | Belum | Di xs kanvas membuang padding horizontal tab (±3,3 px tiap sisi), Play tidak |
| Tabs Options | Belum | Prop `indicatorFixed` sudah diganti `indicatorSize: 'custom'`; belum dijalankan ulang |
| Pagination dan Table Toolbar | Belum | Prop `position` Pagination diganti `page`/`pageCount`; belum dijalankan ulang |
| Layout (Header, Content, Footer, Layout) | Belum | Sider dan Header dibangun dulu; no-footer masih beda 56 px; belum dijalankan ulang |
| Paragraph | Lulus (2026-12-17) | Font Inter dimuat sebelum canvas diukur (sm 33,5% jadi lolos); sisa anti-aliasing teks md 2,6% dalam batas 4% teks |
| Spin Types | Belum (2026-12-17) | Squares, Bars, Dots, Scale rings lulus; Orbit (posisi setengah piksel di Play, 18–57%) dan Ring Dot (sm 4,3%) belum. Play diukur saat diam (animasi dimatikan, `playTree`) |
| Spin, Empty, Statistic, Switch | Belum | Statistic sm 3,7–7,1% piksel; belum dijalankan ulang |
| Text, Title, Link | Terbuka | Di-skip (glyph) |
| FormItem | Tidak ada suite | Perlu suite baru |
| PageHeader, SectionHeader, SideNavbar, Profile, FileUpload, ChipInput, CellValue | Belum dibuat | Lihat 4.1 Batch P1-H |

### 4.2 Kenapa Table dan Select tetap P1 walau susah

Karena frekuensi dan ketergantungan menang atas kompleksitas.

- Table susah, tapi halaman bank tanpa Table tidak ada gunanya.
- Select susah karena butuh perilaku, tapi form tanpa Select tidak lengkap.

Kalo lo turunin Table ke P2 karena susah, P1 lo jadi tidak bisa bikin halaman list bank. Generate P1 jadi tidak ada gunanya.

### 4.3 Aturan P1

- P1 harus bisa bikin 1 halaman penuh tanpa P2 dan P3.
- P1 tidak boleh depend ke P2 atau P3. Kalo ada depend ke P2, berarti komponen itu salah level, harus naik ke P1 atau depend-nya diputus.
- P1 dibikin batch per batch, bukan sekaligus 20 komponen. Batch A lolos parity dulu, baru Batch B.

## 5. P2 — Umum

P2 itu perluasan. Halaman bisa jalan tanpa P2, tapi interaksi belum lengkap.

P2 semua nungguin P1. Jangan bikin P2 sebelum P1 lolos parity.

### 5.1 Daftar P2

**Overlay dan perilaku menengah**

| Komponen | Kenapa P2, bukan P1 | Tergantung ke |
|---|---|---|
| Toast / Message / Notification | Feedback setelah aksi, tidak tiap halaman | P0, Button, Motion P0 |
| Dropdown lanjutan: Cascader | Form khusus, tidak tiap form | P0, Select, Input |

**Form lanjutan**

| Komponen | Kenapa P2 | Tergantung ke |
|---|---|---|
| MultiSelect | Perluasan Select, frekuensi lebih rendah dari Select | P1 Select, Badge, Input |
| Upload | Form file, perlu drag, preview, progress | P1 Button, Progress P2 |
| Autocomplete / Combobox | Input + Dropdown, perilaku keyboard berat | P1 Input, DropdownMenu |
| Tree | Navigasi hirarki, file tree, org tree | P0, Checkbox |

**Lainnya**

| Komponen | Kenapa P2 | Tergantung ke |
|---|---|---|
| ListItem / List | List custom, bukan Table | P0, Avatar, Button |
| Statistic | Angka besar di dashboard | P0 |

### 5.2 Aturan P2

- P2 boleh depend ke P1 dan P0, tidak boleh depend ke P3.
- P2 dibikin setelah P1 lolos parity. Kalo P1 belum lolos, jangan mulai P2, nanti fix P1 akan merembet ke P2.

## 6. P3 — Nanti

P3 itu jarang, khusus, atau butuh lib luar. Halaman tetap jalan tanpa P3.

Jangan masukin P3 ke Generate awal. Generate awal yang kebanyakan P3 akan lama, susah debug, dan 1 gagal akan menghentikan semua.

### 6.1 Daftar P3

| Komponen | Kenapa P3 | Tergantung ke |
|---|---|---|
| Chart | Bukan bagian inti DS, butuh lib chart, frekuensi rendah di halaman bank admin | P0, Card, Tooltip, EmptyState |
| Image / Image Preview | Galeri, preview gambar | P0, Modal |
| Carousel | Landing, promo, bukan inti admin | P0, Button |
| Calendar jadwal | Jadwal penuh dengan acara, bukan panel pemilih tanggal (itu P1-F) | P0, Badge |
| Transfer | Pindah item 2 kolom, kasus khusus | P0, Button, Checkbox, Input |
| Command Palette | Search global, fitur power user | P0, Input, ListItem, Dialog |
| Mentions | Komentar, editor, kasus khusus | P0, Input |
| QRCode | Share, auth, kasus khusus | P0 |
| Watermark | Proteksi dokumen, kasus khusus | P0 |
| Tour / Onboarding | Walkthrough produk, jarang dipakai setelah onboarding | P0, Popover, Button |
| Splitter | Layout 2 panel yang bisa di-resize, kasus khusus | P0 |
| Anchor | Navigasi dalam halaman panjang, kasus khusus | P0 |
| API design system untuk Modula | Modula membaca komponen DS Midas lewat API untuk membuat modul CMS (keputusan 2026-12-13: P3, bukan P1). Bentuknya belum didesain; dikerjakan setelah komponen yang dibutuhkan CMS ada | P0, P1, P2 |

### 6.2 Aturan P3

- P3 boleh depend ke P1, P2, P0.
- P3 dibikin kalo produk sudah butuh beneran, bukan karena mau lengkap.
- Kalo di produk lo ternyata 1 komponen P3 dipakai di tiap halaman, naikkan komponen itu ke P1. Contoh: kalo di Modula ternyata Chart ada di tiap halaman dashboard bank, Chart naik dari P3 ke P1. Konsekuensinya Generate jadi lebih berat, itu sah.

## 7. Cara mindahin komponen antar level

P1, P2, P3 bukan hukum Ant Design. Ini prioritas buat produk lo. Mindahin itu boleh, asal pake 2 pertanyaan ini:

1. Komponen itu ada di tiap halaman produk lo atau tidak?
2. Ada komponen lain yang nungguin dia atau tidak?

Kalo jawabannya iya di dua-duanya, dia harusnya P1, bukan P2 atau P3.

Kalo jawabannya tidak di dua-duanya, turunin ke P2 atau P3, jangan dipaksain di P1 biar keliatan lengkap.

Yang dilarang: mindahin P1 ke P2 cuma karena komponennya susah. Susah bukan alasan turun level. Table susah tapi tetap P1.

## 8. Urutan Generate yang benar

1. **P0 dulu.** Pastikan semua koleksi P0 ada, termasuk 6 variabel Motion. Cek token unresolved = 0.
2. **Generate P1 Batch A.** Statis dulu. Run parity. Lolos, baru lanjut.
3. **Generate P1 Batch B.** Form inti. Run parity. Lolos, baru lanjut.
4. **Generate P1 Batch C.** Table, Pagination, Tabs, Modal, Menu, Layout. Run parity. Lolos, baru P1 dianggap beres.
5. **Generate P2.** Setelah P1 beres semua. Run parity per komponen.
6. **Generate P3.** Hanya kalo produk butuh. Jangan Generate P3 cuma buat lengkap.

Aturan Generate, lihat `parity.md`:

- List dulu master yang sudah ada, skip yang sudah ada, hanya bikin yang belum ada.
- Generate idempotent: dijalanin 2 kali hasilnya sama, tidak nambah duplikat.
- Laporkan mana yang dibuat baru, mana yang di-skip, mana yang di-update binding-nya.

## 9. Checklist sebelum naik level

**Naik dari P0 ke P1, cek:**
- [ ] Semua koleksi P0 ada, termasuk Motion 6 variabel
- [ ] Token unresolved = 0
- [ ] Motion dipakai di Button dan Modal sebagai bukti, dan parity lolos

**Naik dari P1 ke P2, cek:**
- [ ] P1 bisa bikin 1 halaman penuh tanpa P2
- [ ] Semua komponen P1 lolos parity: token, geometry, style, behavior
- [ ] Tidak ada komponen P1 yang depend ke P2 atau P3

**Naik dari P2 ke P3, cek:**
- [ ] P2 lolos parity
- [ ] P3 yang mau dibikin sudah ada kebutuhan produknya, bukan cuma mau lengkap

---

**Ringkasan 1 kalimat:** P0 itu fondasi yang ditunggu semua orang, P1 itu yang bikin 1 halaman bisa jalan, P2 itu perluasan interaksi, P3 itu yang dibikin kalo produk beneran butuh.
