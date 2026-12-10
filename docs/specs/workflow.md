# Alur kerja end-to-end Midas (kondisi saat ini)

Dokumen ini menjelaskan cara Midas dipakai dari awal sampai update design system. Ringkasan dan panduan singkat ada di [../workflow.md](../workflow.md). Aturan di balik setiap langkah ada di [development-spec.md](development-spec.md).

---

## Peran

| Peran | Pekerjaan di Midas |
| --- | --- |
| **Administrator** | Mengelola akun, role, dan akses. Membuat akun lain. |
| **Desainer design system** | Membuat file design system, menyusun komponen dan variabel, lalu publish library. |
| **Desainer produk** | Mendesain layar memakai library, lalu mengatur prototipe. |
| **Asisten AI** | Membaca desain lewat MCP. Dengan token tulis, mengantre perubahan lewat `apply_changes`. |

---

## Alur 0: Masuk dan akses

1. Login dengan akun yang dibuat administrator. Tidak ada pendaftaran.
2. Home menampilkan file yang boleh dibuka sesuai role dan cakupan akses.
3. Indikator simpan di top bar menunjukkan *Saving… / Saved / Offline*. Perubahan dikirim otomatis, hanya page yang berubah.
4. Bila file dibuka di tab lain dan versinya sudah lebih baru, Studio meminta reload atau simpan sebagai salinan.

## Alur 1: Membuat design system

1. Buat file baru, misalnya **CMS Design System**.
2. Susun page, misalnya `Foundations`, `Buttons`, `Forms`, `Table`, dan `Icons`.
3. Buat **Variables** untuk warna, tipografi, spacing, dan radius. Variabel dibuat di Variables window. Satu koleksi membawa satu atau lebih mode (mis. Light dan Dark).
4. Buat komponen dengan variant dan component property. Nama dengan `/` menjadi folder.
5. Buat ikon sebagai komponen di page Icons. Komponen ikon diberi nama `Icon/<nama>`.
6. Buka tab **Assets**, lalu **Generate Design System**. Perintah ini membuat dasar variabel dan ikon yang belum ada, lalu satu master untuk setiap template terdaftar (termasuk Custom template milik dokumen) di page **Design System**, masing-masing dengan demo instance. Satu langkah undo untuk seluruh proses. Bila sebuah template gagal, proses berhenti dan menyebut id-nya.
7. Periksa hasilnya di Diagnostics. Peringatan seperti `part-missing` atau `icon-slot-empty` diperbaiki, atau Auto Fix dijalankan pada master (Auto Fix menambah layer yang hilang dan tidak menghapus apa pun).

## Alur 2: Publish library

1. Buka file design system, lalu **Assets → Publish as library**.
2. Isi nama library dan catatan rilis (opsional).
3. Pilih komponen yang dibagikan. Cari atau pilih semua. Komponen internal (`_` atau `.`) ikut terkirim bila dibutuhkan, tetapi tidak muncul sendiri.
4. Tekan **Publish**. Hasilnya versi bernomor (1, 2, 3, …). Komponen yang dibutuhkan komponen terpilih ikut terkirim. Snapshot versi disimpan di object storage.

## Alur 3: Memakai library di file lain

1. Di file desainer produk, buka **Assets → Libraries**, lalu **Add** library yang diinginkan.
2. Variabel library masuk ke file itu, dan komponennya muncul di Assets untuk dipasang.
3. Pasang instance komponen ke layar. Warna dan teks memakai variabel, bukan nilai lepas.
4. Saat library punya versi baru, tombol **Update** muncul. Update menyamakan salinan komponen yang sudah dipakai ke versi baru.
5. **Remove** melepas library. Komponen dan variabel yang sudah dipakai tetap ada di file.

## Alur 4: Mendesain layar

1. Buat file baru, misalnya **CMS User Management**, lalu aktifkan library design system.
2. Buat frame untuk setiap layar, dengan **auto layout** dan instance komponen.
3. Atur sifat komponen di tab Design (properti instance) dan tab Behavior (props, variant, slot, state).
4. Untuk slot konten, isi lewat tab Design atau tab Behavior. Slot yang hanya menerima templates tertentu hanya menampilkan templates itu.
5. Diagnostics menampilkan masalah yang perlu diperbaiki sebelum lanjut, misalnya hex mentah atau slot yang belum terisi.

## Alur 5: Prototipe dan Play

1. Di tab Prototype, buat interaksi untuk layer: pemicu (klik, dan seterusnya), lalu satu atau lebih aksi (pindah ke frame, buka overlay, tutup overlay, ubah variabel).
2. Aksi berurutan. Urutan bisa diubah dengan drag atau tombol naik dan turun.
3. Tekan **Play**. Play dimulai dari frame yang memuat seleksi. Bila tidak ada seleksi, mulai dari flow start, lalu frame pertama.
4. Di aplikasi desktop, Play berjalan sebagai tab di samping file sumbernya dan menyimpan perubahan yang tertunda lebih dulu.

## Alur 6: Asisten AI lewat MCP

1. Buat token di **API access (MCP)**. Token baru bersifat read. Pilih **Read and write** hanya bila asisten perlu mengubah file.
2. Sambungkan klien MCP ke `https://<alamat-midas>/mcp` dengan header `Authorization: Bearer mdt_…`.
3. Asisten membaca desain lewat `get_file`, `get_page`, `find_layers`, `list_components`, dan `get_variables`.
4. Asisten mengubah desain lewat `apply_changes`. Studio yang sedang membuka file menerapkan batch sebagai satu langkah undo. Hasilnya dicek lewat `get_operation`.
5. Batch yang ditolak tidak diterapkan sama sekali. Alasannya ada di hasil.

Detail tool ada di [../mcp.md](../mcp.md). Panduan membuat desain untuk agen ada di [../ai-design-guide.md](../ai-design-guide.md).

## Alur 7: Update design system (siklus berulang)

1. Desainer design system mengubah komponen, misalnya menambah variant, lalu **Publish as library** lagi. Versi baru mendapat `seq` berikutnya.
2. File pemakai menampilkan **Update** di Assets → Libraries. File tetap di versi lama sampai di-update.
3. Desainer produk menekan **Update**. Salinan komponen yang sudah dipakai menyesuaikan diri ke versi baru.
4. Perubahan yang merusak (komponen, prop, variant, atau variabel dihapus) perlu diperiksa sebelum Update, karena layar yang memakainya bisa berubah.

## Alur 8: Mengelola file dan library

- **Hapus file**: file dipindah ke sampah (`trashedAt`). Penghapusan final mengisi `deletedAt`.
- **Unpublish library**: dari Home. File sumber tetap ada, dan file pemakai kehilangan library itu sampai ditambahkan lagi.
- **Impor dan ekspor**: file diekspor sebagai `.midas` (`GET /api/files/:id/export`) dan diimpor lewat `POST /api/files/import`.

---

## Ringkasan alur

```text
Desainer DS ──Generate Design System──► master template di page "Design System"
      │
      └──Publish as library──► versi 1, 2, 3, … (snapshot di S3)
                                       │
Desainer produk ──Add library──────────┤
      │                                │ Update (menyamakan salinan)
      ▼                                ▼
  layar (instance, auto layout, variabel)
      │
      ├──► Prototype (aksi, overlay, variabel) ──► Play
      │
      └──► MCP: baca desain, antre apply_changes ──► diterapkan Studio, satu langkah undo
```
