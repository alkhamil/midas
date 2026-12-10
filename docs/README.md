# Indeks dokumentasi Midas

Dokumen dikelompokkan menurut status. Kalau ada yang bertentangan dengan kode, kode dan dokumen di bagian **Sumber kebenaran** yang menang. Keputusan perilaku engine ada di `behavior-spec.md`.

## Sumber kebenaran dan aturan kerja

| Dokumen | Isi |
|---|---|
| [../AGENTS.md](../AGENTS.md) | Aturan kerja untuk agen dan kontributor: prinsip, aturan permanen, keputusan, catatan kode, known issues. |
| [behavior-spec.md](behavior-spec.md) | Spesifikasi Behavior engine. Sumber kebenaran keputusan. Dibaca sebelum setiap tugas engine. |
| [roadmap.md](roadmap.md) | Rencana fase 0 sampai 4 dan status tiap item (diperbarui 2026-12-01). |
| [../GLOSSARY.md](../GLOSSARY.md) | Istilah domain: template, slot, variant, instance, library, dan lainnya. |

## Panduan pemakaian dan operasi

| Dokumen | Isi |
|---|---|
| [setup-lokal.md](setup-lokal.md) | Setup dari nol, perintah, dan masalah umum. |
| [workflow.md](workflow.md) | Alur library: publish, pakai di file lain, Update, Remove, dan tempat data disimpan. |
| [mcp.md](mcp.md) | Server MCP untuk asisten AI: token, tool baca dan tulis, op `apply_changes`. |
| [ai-design-guide.md](ai-design-guide.md) | Panduan agen AI untuk membuat desain lewat `apply_changes`. |
| [deploy-gratis.md](deploy-gratis.md) | Deploy Render + Neon + Cloudflare R2 (ada blocker Rust pada Dockerfile). |
| [deploy-coolify.md](deploy-coolify.md) | Deploy di Coolify, satu stack (ada blocker Rust pada Dockerfile). |
| [manual-test.md](manual-test.md) | Checklist uji manual Behavior, dijalankan dari risiko tertinggi. |
| [component-recipe.md](component-recipe.md) | Ringkasan kontrak visibilitas dan parity untuk template baru. |

## Spesifikasi fitur yang sudah dibangun

| Dokumen | Isi | Status |
|---|---|---|
| [slots.md](slots.md) | Slot konten: box, plus, seed, accepts, preferred. | Dibangun; sisa dan gap di bagian 5. |
| [input-managed-text.md](input-managed-text.md) | Teks yang dikelola pada Input (value, prefix, suffix, counter). | Dibangun. |
| [list-pattern.md](list-pattern.md) | Pola daftar (box dengan count dan window, Pagination). | Dibangun sebagian (langkah 2). |
| [table.md](table.md) | Table: sel, baris, sort, kolom, dan langkah berikutnya. | Dibangun sebagian; belum di browser. |
| [prototype-spec.md](prototype-spec.md) | Tab Prototype: interaksi, aksi, overlay, variabel. | Dibangun sebagian (lihat Status di dokumen). |
| [react-package.md](react-package.md) | Paket React dari library, registry npm, dan situs dokumentasi. | Ada di server. |
| [fase-1-gaps.md](fase-1-gaps.md) | Komponen Fase 1 yang belum sesuai spec, per baris. | Catatan kerja. |

## Rencana, studi, dan rancangan (belum dibangun sepenuhnya)

| Dokumen | Isi | Status |
|---|---|---|
| [specs/web-components.md](specs/web-components.md) | Daftar komponen web dan prioritasnya (P1 dan seterusnya). | Sebagian sudah dibangun; status di dokumen dan `roadmap.md`. |
| [specs/essential-components.md](specs/essential-components.md) | Komponen esensial dan status tiap item. | Acuan status komponen. |
| [rust-plan.md](rust-plan.md) | Rencana inti Rust (`crates/`) per fase. | Berjalan; status per fase di dokumen. |
| [rust-migration-analysis.md](rust-migration-analysis.md) | Studi FigCraft sebagai acuan inti Rust. | Studi, tidak ada perubahan kode. |
| [ai-plan.md](ai-plan.md) | Investigasi generasi desain AI. | Investigasi; tidak ada kode. |
| [play-from-tsx.md](play-from-tsx.md) | Usulan Play dari TSX. | Usulan; belum dibangun. |
| [form-validation.md](form-validation.md) | Aturan dan validasi FormItem. | Rancangan; belum dibangun. |
| [specs/appearance.md](specs/appearance.md) | Pilihan mode dan variant per aksi. | Audit dan rancangan; belum ada kode. |
| [prototype-vs-figma.md](prototype-vs-figma.md) | Perbandingan Prototype Midas dengan Figma. | Catatan perbandingan. |
| [redesign-plan.md](redesign-plan.md) | Rencana dan log perubahan tampilan. | Log hidup: tambahkan entri per perubahan. |
| [perf-baseline.md](perf-baseline.md) | Pengukuran performa dasar (tanpa optimasi). | Pengukuran. |

## Spesifikasi awal (historis)

Dokumen ini ditulis sebelum keputusan server-first dan sebelum fitur Code Builder, paket frontend, dan CLI dihapus. Isinya tidak lagi berlaku kecuali bagian yang tercatat di dokumen lain.

| Dokumen | Isi |
|---|---|
| [specs/development-spec.md](specs/development-spec.md) | Spesifikasi awal Code Builder dan Design System Library. Historis. |
| [specs/workflow.md](specs/workflow.md) | Alur awal end-to-end, termasuk Code Builder. Historis; gunakan [workflow.md](workflow.md). |

## Lain-lain

| Dokumen | Isi |
|---|---|
| [agents/issue-tracker.md](agents/issue-tracker.md) | Issue tracker: GitHub Issues di `alkhamil/midas` lewat `gh`. |
| [agents/domain.md](agents/domain.md) | Cara skill membaca dokumen domain (`GLOSSARY.md`, `docs/adr/`). |
| [../scripts/ant-design/README.md](../scripts/ant-design/README.md) | Membangun `Ant Design.midas` sebagai design system. |
| [../plan.md](../plan.md) | Rencana 2026-10-29 dari branch lain. Sudah digantikan `roadmap.md`. |
