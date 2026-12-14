# Midas Roadmap

Diperbarui 2026-12-11 dari kondisi kode (`AGENTS.md`, `docs/behavior-spec.md`, `docs/slots.md`, `docs/prototype-spec.md`, `docs/rust-plan.md`). Kalau ada yang beda, dokumen-dokumen itu yang menang. Urutan level komponen (P0 sampai P3) ada di [prioritas-p0-p3.md](prioritas-p0-p3.md); aturan parity ada di [parity.md](parity.md).

Urutan fase: **0 → 1 → 2 → 3 → 4**. Fase berikutnya baru mulai kalau exit criteria fase sebelumnya terpenuhi.

Legenda: `[x]` = kode ada dan teruji unit test; `[ ]` = belum; catatan "browser" = belum diverifikasi di browser.

## Prinsip (berlaku di semua fase)

- "Sesuai Ant Design" = struktur saja (variant, props, state, size, slot). Nama bebas Midas.
- Semua nilai dari variable file (Primitives → Semantic), tidak disalin dari antd.
- Hug/fill/fixed milik node, tidak pernah ditulis engine.
- Engine generik dan schema-driven. Tidak ada kode khusus per component di engine.
- Satu stroke, satu penggambar (`stroke-area` di core Rust, `geometry/stroke-area.js`, dipakai bersama Play dan codegen).
- Strict: tanpa legacy, tanpa migration shim. File lama di-regenerate.
- Preview-only state (hover/active/focus) color-only, studio-only, ditolak saat disabled. Animasi hanya di Play/codegen.
- Tiap perubahan yang menambah aturan, lokasi file, atau known issue: update `AGENTS.md` 1 sampai 3 baris.

---

## Prioritas P0 sampai P3 (audit 2026-12-11)

Aturan naik level dan isi tiap level ada di [prioritas-p0-p3.md](prioritas-p0-p3.md). Bagian ini mencatat keadaan kode terhadap dokumen itu.

**P0 (Foundations): selesai (ditutup 2026-12-14, `prioritas-p0-p3.md` §3).** Sudah ada: Primitives, Semantic (nama Ant), Typography, spacing (`space-*`), radius, border, icon size, dan token effect (shadow).

- [x] Motion Duration (`duration-fast` 100, `duration-base` 200, `duration-slow` 300, ms) dan Motion Easing (`easing-out`, `easing-in-out`, `easing-linear`) sebagai koleksi global, di `ant-map.json` (`Motion`) dan di snapshot. Token kind `duration` dan `easing` diterima oleh schema dan resolver (`motion-tokens.test.js`).
- [x] Button memakai variabel motion: transisi focus (ring) membaca `--motion-duration-base` dan `--motion-easing-out`. Stylesheet yang membacanya menutup dengan blok `:root` dari collection Motion di dokumen (`motionRootCss`), sehingga Play dan export sama. Export ditolak sampai Generate base membuat variabelnya.
- [x] Modal (`antd-dialog`) punya motion (2026-12-13, keputusan: tanpa state buka). Buka dan tutup tetap milik overlay Prototype, jadi animasi masuk adalah `motion.enter` pada root (keyframe opacity 0 dan scale 0,9 ke tampilannya sendiri, `--motion-duration-slow` dan `--motion-easing-out`), diputar saat root digambar (overlay terbuka atau mount) di Play dan export. Keluar memakai `motion.exit` yang sudah ada (dismiss, Esc). Reduced motion mematikan animasinya. Canvas tetap statis. Parity browser Dialog lolos di semua Size dan state (`dialog.browser.test.mjs`, 2026-12-13).
- [x] Parity browser Button (`parity-fixture.browser.test.mjs`, frame Parity/Button/*): lolos semua state (2026-12-13): geometri 0,5px, pixel share di bawah 1.5% dengan mask tepi glyph (`maskEdges` di `pixelDiff`, `docs/parity.md` 5.1; piksel datar dibandingkan tanpa blur, jadi inti glyph yang salah tetap gagal). Loading punya mismatch nyata: border transparan dicampur putih, jadi muncul garis terang 1px; kini dicampur transparan (`blockedRules`). Modal belum dites.
- [x] Z-index dan level shadow dicek (2026-12-13). Z-index belum ada sama sekali dan popup memakai literal (`z-index: 10` dan `1`): kini koleksi `Z-index` (Base: `z-dropdown` 1000, `z-popover` 1010, `z-drawer` 1020, `z-modal` 1030, `z-toast` 1040, `z-tooltip` 1050; mapping `ZIndex` di `ant-map.json`, snapshot, `staticPlan`), dibaca engine lewat `var(--z-...)` dan ditulis ke `:root` oleh `zRootCss` (bukan tokenKind template). Kotak opsi Select dan menu Breadcrumb memakai `z-dropdown`. Level shadow sudah cukup: `none`, `card-borderless` (halus), `secondary` (float). `handle`, `card-hover` dan `card-borderless` per komponen adalah keputusan lama, tidak diubah. Popover, drawer dan tooltip templatenya ada sejak 2026-12-13 (Batch P1-D, diserap dari Modula; lihat `prioritas-p0-p3.md`), dan popup memilih lapisannya (`layer`: dropdown, popover, tooltip). Belum dipakai: modal, toast.

P0 sudah selesai, jadi P1 boleh digenerate. P1 belum dianggap beres: parity browser untuk Batch P1-D sampai P1-G dan Batch C belum dijalankan, dan P2 tetap menunggu P1 lolos parity (`prioritas-p0-p3.md` §3.3 dan §8).

**P1 (inti), menurut `prioritas-p0-p3.md` §4.1:**

| Batch | Sudah ada (template) | Belum ada |
|---|---|---|
| A statis | Button, Tag, Badge, Card, Alert, Avatar, Divider, Text, Title, Paragraph, Link, Empty, Skeleton, Spin | |
| B form | Input, Checkbox, Radio, Switch, Select (dropdown lewat popup generik), FormItem (schema saja, tanpa validasi) | |
| C struktur | Table (parsial: sort di Play, Col, Size), Pagination, Tabs, Dialog, Breadcrumb, Menu (`antd-menu` + `antd-nav-item`, 2026-12-13) | Layout (`antd-layout` + Header, Content, Footer, 2026-12-13), DropdownMenu (`antd-dropdown-menu`, 2026-12-13) |

## Fase 0: Stabilisasi (sebelum component baru)

Tujuan: fondasi Button bersih, supaya component lain tidak mewarisi bug.

- [x] Fix stroke: satu penggambar (host border vs overlay), tanpa outline permanen di base rule
- [x] Fix label Button di Play (`rootLayoutOf` / `labelLayoutOf` / `generateComponent(master)`)
- [x] Fix icon slot: fill slot, gap default 16, icon tampil di Play, picker start/end untuk `both`
- [x] Disabled state tidak mewarisi hover/pressed/focus
- [x] Bikin `AGENTS.md` awal: Decisions, Code map, Known issues, Antrean
- [x] Push branch `feat/fahmi` (sudah ada di origin)
- [x] Catat known issue: test `selColorSwatch` gagal (pre-existing) — basi, tidak ada di repo (triase 2026-10-31)

Triase 2026-10-31 (baseline: builder-core 642 lulus, studio 43 lulus, 0 gagal). Baseline terakhir di `AGENTS.md`: builder-core 842, studio 53, 0 gagal.

**Exit:** Button outlined/solid/dashed tampil benar di canvas, Play, dan codegen. **Terpenuhi** (dikonfirmasi user 2026-11-18).

---

## Fase 1: Component schema + template + behavior

Tujuan: semua component punya schema JSON, template sebagai component, dan behavior-nya.

Referensi struktur: `D:\antd-ref\components\<nama>` (read-only).

| Batch | Component | Status |
|---|---|---|
| 1 | Input (kind `text`, `password`, `textarea`) | ✅ Kode selesai. Text dan Password single-line; Textarea (kind `textarea`) multi-line. Browser: lihat `docs/input-managed-text.md`. |
| 2 | Checkbox, Radio, Switch | ✅ Kode dan template ada. Radio Group sudah ada (batch A, lihat di bawah). |
| 3 | Tag, Alert | ✅ Kode dan template ada. Alert punya slot icon, close, action, dan Banner. |
| 2a (tambahan) | Badge, Card, Divider, Avatar, Text, Title, Paragraph, Link, Icon Button, FormItem, List, InputNumber | ✅ Kode ada (registry dan template). Badge corner count belum dibuat. |
| 4 | Spin, Empty, Search Field | ✅ Kode, test unit, dan browser lulus (2026-11-19). |
| 5a | Statistic (Tier 0) | ✅ Kode, template, unit test, conformance. Browser lulus (`spin-empty-search.browser.test.mjs`, 2026-11-24). Size xs sampai xl. |
| 5c | Skeleton (`antd-skeleton`) | 🟡 Satu komponen; Type memilih Text, Paragraph, Avatar, Button, Input, Image, Node. Shape, Avatar Shape, Block, glyph hanya muncul untuk tipe yang punya. Active aktif default. Builder-core 2936 lulus. Browser parity lulus di semua Type dan Size (`skeleton-parity.browser.test.mjs`, 2026-12-01). Avatar belum punya jarak ke teks. |
| M1 | Modula batch 1 (P1-D): Tooltip, Popover, Drawer | 🟡 Tooltip: parity lulus di semua Size dan semua placement tetap (top, bottom, left, right, dan sudutnya), 2026-12-14. Bubble keluar dari layout sesuai placement (`popupOffsetOf`). `auto` tidak masuk parity: Play mengukur ruang dan bisa membalik sisinya, jadi kanvas tidak bisa mencocokkannya. Popover: parity lulus di semua Size dengan placement top (2026-12-14); placement lain belum diuji. Drawer: parity lulus di semua Size dan state (width, close, title, footer; `drawer.browser.test.mjs`, 2026-12-14). Body kosong tetap menampilkan area jatuh 56px di kanvas, jadi tes mengisi Body dengan satu layer. |
| M2 | Modula batch 2 (P1-E): Segmented, Accordion, Stepper | 🟡 Template, tes unit, Play (pilihan eksklusif, buka tutup di tempat, Single open, status mengikuti `current`, vertikal, badge). Segmented: parity lulus di semua Size, hug dan full width (`segmented-parity.browser.test.mjs`, 2026-12-14). Accordion: parity belum lulus (2026-12-14). Size dari Design tab sampai ke item (`followOwnerMode`). Selisih: chevron 14px (xs) sampai 4px (xl) beda posisi di Play, dan item ketiga di lg tertutup di Play walau prop defaultOpen true (data sudah benar; state buka-tutup Play belum ditelusuri). Tes `accordion-parity.browser.test.mjs` belum di-commit. Stepper: parity belum. |
| M3 | Modula batch 3 (P1-F): Rating, Slider, Calendar, Time Panel, Date Picker, Time Picker | 🟡 Template, tes unit, Play (klik bintang, geser slider, kalender dengan keyboard dan rentang, kolom waktu, clear). Browser parity belum. Textarea sudah ada sebagai Input kind textarea. |
| 5d | Tabs (`antd-tabs` + `antd-tab`, P1) | 🟡 Kode, template, unit test (2026-11-26). Klik tab di Play memilih satu dan mematikan yang lain (toggle `exclusive`). Tambah tab lewat Plus (seperti Breadcrumb), seleksi browser lulus (`tabs.browser.test.mjs`), parity canvas dan Play lulus (`tabs-parity.browser.test.mjs`). Tab kartu (Type card), icon pada tab, dan Indicator Align sudah ada (2026-12-02). Tutup tab sudah ada (Play, lewat Closable). Parity dengan Closable, Centred, dan Fixed indicator lulus di semua Size (`tabs-options-parity.browser.test.mjs`, 2026-12-01). Belum: isi panel per tab (menunggu data Prototype), posisi tab, tab bisa diseret, dan parity untuk Type card dan Show Indicator di browser. Detail di `docs/specs/web-components.md` (Tabs). |
| 5b | Progress (Tier 0) | 🟡 Keputusan diambil (2026-12-13, user): lebar persen lewat rasio di sync (`ratio`, `ratio.js`, dipakai Slider). Progress belum dibangun; ia memakai mekanisme yang sama. |
| A | Pagination, Breadcrumb, Table Toolbar | 🟡 Kode, template, unit test, conformance (2026-11-23). Browser parity lulus (`navigation-toolbar.browser.test.mjs`). Pagination menampilkan halaman sebagai teks (tanpa daftar tombol halaman). Breadcrumb tiga item tetap dengan separator statis "/". Table Toolbar: Filters menunggu Select. |
| A | Radio Group | 🟡 Satu nilai dari Radio eksklusif di kotak opsi (2026-11-26, keputusan user). Klik di Play dan pilihan di canvas mengosongkan yang lain. Browser lulus (`radio-group.browser.test.mjs`). Plus sudah ada (batch `addable`, mulai dengan dua Radio). Belum: prop `options` dan `value` berbasis data, export state pilihan. |
| 1b | Toast (`antd-toast`, P1) | 🟡 Kode, template, unit test (2026-12-07): Type, Size, judul, deskripsi, aksi (Button), tutup, tanpa border dengan shadow. Penempatan dan durasi auto-close belum (perilaku Play, belum ada di engine). Parity browser belum dijalankan. |
| 1c | Select dropdown (2026-12-07) | 🟡 Popup generik (`popups`, `prototype/popup.js`): trigger membuka daftar di Play, ditutup klik luar, Escape, pilihan, dan tombol panah. Belum: MultiSelect, ekspor klik luar dan tombol, kontrol Open di panel Behavior. Navigasi keyboard di daftar (panah, Home, End, Enter, Escape). Tes browser `select-dropdown.browser.test.mjs` lulus (2026-12-14): tes macet ternyata karena Generate Design System membuat main thread sibuk ±15 dtk per Select, bukan bug rAF. Tes sekarang membangun Select sendiri (`templateAlone`) setelah master Option. Parity canvas dan Play belum dijalankan. |
| 5+ | Select, Table, dll. | ✅ Select (`antd-select`) dan Table (`antd-table`, parsial) ada. Dialog ada (`antd-dialog`, parity lulus 2026-11-26). Layout dan DropdownMenu ada (2026-12-13). |

Per component, selesai kalau:
- [ ] Schema JSON (collections, persistent props, slots, features)
- [ ] Template by hand sebagai data schema
- [ ] Auto-bind (collection bind, auto-match, mode write)
- [ ] Diagnostics hanya cek collection yang dibutuhkan
- [ ] State: hover/focus/focus-visible/disabled
- [ ] Play + codegen
- [ ] Test untuk binding dan kind baru
- [ ] `AGENTS.md` terupdate

Catatan: Input (batch 1) memenuhi semua item kode di atas. Item browser tetap terbuka untuk semua component.

**Exit:** semua component P1 menurut `prioritas-p0-p3.md` §4.1 punya template yang jalan di canvas, Play, dan codegen. Terpenuhi (P0 selesai 2026-12-13, Layout dan DropdownMenu 2026-12-13); parity browser DropdownMenu hanya perilaku Play.

---

## Fase 2: Prototype + Play (DOM)

Tujuan: preview DOM setia ke canvas dan prototype lengkap.

Prototype (`docs/prototype-spec.md`):
- [x] Conditional (Round 7: model, validator, Play, panel).
- [x] Prototype: interaksi punya daftar aksi berurutan (decision 18, versi 2), dan panel bergaya Figma (kartu per interaksi, aksi sebagai blok). Drag untuk mengurutkan aksi top-level sudah ada (`prototype-drag.browser.test.mjs`). Belum: drag di cabang conditional.
- [x] Set variable (decision 17): model, validasi, Play (nilai untuk sesi, dokumen tidak ditulis), panel. `set-variable.browser.test.mjs`.
- [x] Overlay / dropdown / popover (decision 15 dan 16): model, validasi, player, Play, panel. `overlay.browser.test.mjs`, `overlay-panel.browser.test.mjs`. Export overlay tidak direncanakan (prototype preview, bukan kode komponen).
- [x] Interaksi Modal lewat `antd-dialog`: open/close, klik luar, Escape (`dismissKey`), dan loading di Play (`dialog.browser.test.mjs`, 2026-11-26). Input dan Alert: Play dicek di browser (`alert.browser.test.mjs`, `input-live.browser.test.mjs`).

Fidelity Play:
- [ ] Grid layout di Play — **ditunda (2026-11-26)**. Desain tetap CSS grid 12 kolom (keputusan 2026-11-25), tapi belum dibangun: grid bukan tipe layout di model dokumen (hanya horizontal, vertical, dan none), dan butuh perubahan canvas, engine, Play, dan codegen. Dikerjakan hanya kalau ada kasus pakai yang butuh reflow kolom (form, dashboard) yang tidak tercapai dengan nested auto layout.
- [x] Mask di auto layout: mask rect dan ellipse menjadi clip-path pada layer di atasnya, dengan posisi tersimpan (`prototype-fidelity.test.js`). Mask bentuk lain atau pada layer yang dirotasi masih dilaporkan, tidak digambar.
- [x] Motion (Play dan codegen saja, bukan canvas): sudah untuk Button, Input, Checkbox, Radio, Switch, Divider
- [x] Audit stroke overlay: `stroke-area.browser.test.mjs` membandingkan canvas dan Play untuk setiap alignment, bentuk, paint, dash, dan per-side.
Opsional:
- [ ] Generator schema dari source antd (struktur saja, nilai tetap dari variable)

Di luar daftar ini tapi masih rencana (lihat `docs/play-from-tsx.md`, `docs/form-validation.md`, belum dibangun):
- [ ] Play dari TSX (langkah 1 sampai 9)
- [ ] Validasi FormItem (rules, validateStatus, trigger)

**Exit:** flow prototype dengan conditional, variable, dan overlay jalan di Play tanpa beda dengan canvas. **Terpenuhi, sisa grid**: conditional, variable (`set-variable`), dan overlay sudah jalan di Play. Grid layout masih ditunda.

---

## Fase 3: Publish library + dokumentasi live

Tujuan: library bisa dipublish dan tiap component punya dokumentasi dengan live preview.

Status: **belum mulai.**

- [ ] Format paket library (components + variables + schema + versi)
- [ ] Flow publish / update / versioning
- [ ] Konsumsi library dari file lain
- [ ] Situs dokumentasi, satu halaman per component
- [ ] Live preview per level: Component → Variant/Property → State → Slot
- [ ] Props table dari schema (otomatis, bukan ditulis tangan)
- [ ] Contoh codegen per component

**Exit:** library dipublish dari Midas, dan tiap component punya halaman docs dengan live preview yang berubah mengikuti property.

---

## Fase 4: Icon di server

Tujuan: icon reusable tanpa harus ditaruh di page design.

Status: **belum mulai.** Icon saat ini masih dari page `Icons` dan `ICON_SET` (lihat `AGENTS.md`).

- [ ] Penyimpanan icon di server (upload, kategori, nama unik, versi)
- [ ] API list / search / fetch (SVG)
- [ ] Icon picker baca dari server (ganti sumber "semua component di semua page")
- [ ] Icon slot menyimpan referensi ke server, bukan salinan node
- [ ] Play dan codegen resolve icon dari server
- [ ] Migrasi icon yang sekarang ada di page design (di-regenerate, tanpa shim)
- [ ] Icon ikut paket library di Fase 3

**Exit:** file baru bisa memakai icon tanpa membuat page icon.

> Catatan: Fase 4 ada di akhir, tapi picker icon dipakai sejak Fase 1. Selama Fase 1 sampai 3, abstraksi sumber icon (`iconSource`) dijaga terpisah dari picker supaya pergantian ke server nanti kecil.

---

## Jalur Rust (paralel, `docs/rust-plan.md`)

| Fase Rust | Status |
|---|---|
| 0 WASM bridge | Selesai |
| 1 Paint dan stroke | Selesai (2026-11-13) |
| 2 Shell Tauri | Sedang berjalan (`feat/desktop-shell`) |
| 3 Model dokumen di Rust | Belum mulai |
| 4 Auto design system di Rust | Belum mulai |
| 5 Canvas renderer di Rust | Gated |
| 6 Compiler Play ke HTML/CSS di Rust | Belum mulai |
| 7 Keputusan UI | Gated |

---

## Known issues

- Test `selColorSwatch` tidak ada di repo (triase 2026-10-31) — isu basi, ditutup.
- Hampir semua fix terbaru belum diverifikasi di browser (tanpa browser automation). Checklist ada di `docs/manual-test.md`, `docs/slots.md` bagian 6, dan `docs/input-managed-text.md` bagian 6.
- Suite browser punya kegagalan yang sudah diketahui (lihat `AGENTS.md`, Known issues).
- `spin-empty-search.browser.test.mjs` (Switch, Statistic, Spin, Empty, Search Field): tercatat lulus (2026-11-19 dan 2026-11-24), dan Play dicek manual aman (2026-12-01). Satu run ulang di 2026-12-01 gagal di kelima kasus pada selisih piksel (geometri lolos, screenshot Play kosong abu-abu). Dugaan: harness, belum dibuktikan. `paragraph-parity.browser.test.mjs` (2026-12-01, baru) gagal: geometri lolos, selisih piksel 21 sampai 31%. Penyebab di harness: root Play di x = -150 (keluar viewport kiri), `scrollIntoView` tidak bisa memusatkannya, dan screenshot clip di luar viewport terpotong. Perbaikan ada di `parity-helpers.mjs` (dipakai semua parity), belum dikerjakan.
- 2026-11-17, langkah 1 (exporter): `.jsx` untyped tidak lagi memuat sintaks TypeScript (`codegen.js`, `fillHelpers(false)`); hash pin Button dan Input di `icon-button-wave.test.js` di-repin setelah diff hanya memuat anotasi yang dibuang. 2626 tes builder-core lulus. `export-parity`: Button lulus. Input gagal di keadaan kosong: input tidak berada di posisi yang sama antara export dan Play (sm, md, lg, xl, "empty"). Itu selisih geometri yang sudah tercatat sebagai drift (placeholder tanpa elemen Play, gap nilai), belum diperbaiki. Satu percobaan pertama juga gagal karena navigasi halaman, tidak terulang di percobaan kedua.
- 2026-11-17, lanjutan: `export-parity` lulus penuh (Button dan Input). Penyebab selisih Input: `syncParts` (`midas.js`) menghapus salinan placeholder master saat value terisi, lalu menyalin ulang saat ganti Size, sehingga ada dua layer placeholder. Sekarang hanya part yang dibuat instance sendiri yang dihapus. `parts` browser lulus. Unit test studio: 6 gagal di `desktopBridge.test.js`, sama dengan kode sebelum perubahan (sudah ada sebelumnya, bukan dari perubahan ini).
- 2026-11-17, langkah 2 (tes basi): `input-live` dan `limits` lulus setelah locator dipersempit ke `input.input-value` (frame Play memuat InputNumber dari stage yang sama). `strict-parity`: ekspektasi outline Input dimatikan (outline transparan saat rest) dan check placeholder kini memastikan tepat dua baris, Input dan placeholder. Yang masih gagal, keputusan Anda: (1) Input piksel 8,0 sampai 8,5% vs batas 8% (sisa rasterizer?); (2) Button xl outline 0,68px vs 0,5px (geometri, bukan tes). Selisih teks Button xs rest (1,13px) berubah-ubah antar run.
- 2026-11-17, lanjutan: penyebab piksel Input 8% bukan teks (mask teks memperburuk angka). Penyebabnya view menu Play (View options) yang tertinggal terbuka dan menimpa ujung kanan Input saat screenshot; `playTree` sekarang menutupnya dengan Esc. Piksel Input turun ke 0,0 sampai 0,5%. `strict-parity` sekarang lulus penuh (50 pair). Outline Button diukur dari box root (`outlineFromBox`), bukan dari tepi piksel screenshot, karena tepi piksel bergeser 0,7px oleh posisi sub-piksel sementara box cocok dalam 0,02px. Keputusan user: pilihan 1.
- 2026-11-17, langkah 3 (Alert): penyebab rootWidth adalah kelas CSS root yang membawa lebar master 400px ke semua instance. Sekarang `rootClassWidth` (layout.js) dipakai codegen dan Play; instance yang fill atau hug di root tidak membawa lebar itu. Keputusan user: rootWidth 400 hanya default saat dibuat, Play mengikuti canvas, banner tetap fill. `alert.browser.test.mjs`: 30 pair lulus. Builder-core 2629 lulus. Belum dikerjakan: slot kosong 444px.
