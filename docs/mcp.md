# MCP: Midas untuk asisten AI

Midas punya server **MCP** (Model Context Protocol) di `POST /mcp` (Streamable HTTP, tanpa sesi). Asisten AI seperti Claude atau Cursor bisa **membaca** desain Anda: daftar file, struktur layer, komponen, dan variabel. Dengan token **write** (lihat Akses), asisten juga bisa **mengantre perubahan** lewat `apply_changes`; perubahan itu diterapkan oleh tab Studio yang sedang membuka file tersebut.

## Akses

- Setiap user membuat **token API pribadi**: avatar/workspace → **API access (MCP)** → **Create**. Token (`mdt_…`) tampil **sekali**; yang disimpan server hanya hash-nya.
- Asisten bertindak **sebagai pemilik token**: ia hanya melihat file yang boleh dibuka user itu (role dan cakupan akses berlaku). Token berhenti bekerja saat dicabut (**Revoke**) atau user dimatikan.
- Token baru bersifat **read** (hanya membaca). Di API access, pilih **Read and write** untuk token yang boleh mengubah file (peringatan muncul). Token read yang memanggil `apply_changes` ditolak.
- Tanpa token yang sah, `/mcp` menjawab 401.

## Menyambungkan

Claude Code:

```bash
claude mcp add --transport http midas https://<alamat-midas>/mcp --header "Authorization: Bearer mdt_xxx"
```

Klien lain (JSON):

```json
{ "mcpServers": { "midas": { "type": "http", "url": "https://<alamat-midas>/mcp", "headers": { "Authorization": "Bearer mdt_xxx" } } } }
```

Di pengembangan lokal alamatnya `http://127.0.0.1:4000/mcp` (atau lewat Studio di `:5173` yang mem-proxy `/mcp`).

## Tools

| Tool | Fungsi |
|---|---|
| `list_files` | Daftar file yang boleh dibuka (filter nama) |
| `list_folders` | Folder yang boleh dibuka |
| `get_file` | Halaman file beserta frame tingkat atasnya, dan ringkasan variabel |
| `get_page` | Pohon layer satu halaman (atau satu layer); dipotong bila besar (`depth`, `max_layers`, `layer_id`) |
| `get_layer` | Semua properti satu layer, path-nya, dan anak langsungnya |
| `find_layers` | Cari layer menurut nama atau isi teks |
| `list_components` | Component set (dengan properti variant) dan komponen tunggal |
| `get_variables` | Koleksi variabel, mode, dan nilainya per mode |
| `apply_changes` | **Tulis** (token write): antre satu batch perubahan (`label`, `ops`) untuk tab Studio yang membuka file. Batch diterapkan sebagai satu langkah undo, atau ditolak utuh bila ada pemeriksaan yang gagal. Kedaluwarsa setelah 10 menit bila tidak diterapkan |
| `get_operation` | Status satu batch: `pending`, `applied`, `rejected` (dengan alasan), atau `expired`. Bila `applied`: `created` (indeks op → id layer yang dibuat), `saved` (false bila belum tersimpan; menjadi true saat simpan berikutnya berhasil), dan gambar PNG tiap frame tingkat atas yang disentuh batch (paling banyak tiga) |
| `get_design_guide` | Panduan membuat desain: aturan, cara mencari id template/prop/slot, dan semua op dengan contoh. Baca sebelum `apply_changes` pertama (isi di `docs/ai-design-guide.md`) |

Op yang dikenal: `addLayer` (`id`, `kind` frame|text, `parent_id`, posisi, ukuran, teks), `setProp` (`layer_id`, `prop`, `value`), `insertInstance` (`id`, `component_id`, `parent_id`), `fillSlot` (`layer_id`, `slot`: Plus), `bindVariable` (`layer_id`, `prop`, `variable_id`). Id `insertInstance` dibuat Studio; cari lewat `find_layers` untuk memakainya di batch berikutnya.

Op tambahan (slice 3): `moveLayer` (`layer_id`, `x`, `y`), `resizeLayer` (`layer_id`, `w`, `h`), `deleteLayer` (`layer_id`). Ditolak untuk layer yang dikelola instance-nya; `moveLayer` juga ditolak untuk anak frame auto layout.

Hasil baca menyebut `version` dan `savedAt`: keadaan terakhir yang tersimpan. Perubahan yang belum tersimpan di tab yang terbuka belum terlihat.

`list_components` menyebut, per master, `templateId`, `props` (dengan nilai yang boleh: `allowed`, dan `default`), dan `slots` (dengan `addable` untuk slot yang menerima Plus).

Jawaban dibatasi ±90 ribu karakter; bila terpotong, persempit dengan `layer_id`, `depth`, `limit`, atau `query`.
