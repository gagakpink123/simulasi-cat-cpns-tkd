# Pemisahan Bank Soal Eksternal Runtime, Konsolidasi 510 Soal HOTS, dan Validasi Otomatis

Memisahkan seluruh data soal dari bundel kode aplikasi ke berkas JSON publik yang dimuat secara *runtime* melalui `fetch()`, menggabungkan 510 soal HOTS yang telah disusun agar simulasi resmi 110 soal CAT BKN aktif penuh, serta menambahkan validasi struktur dan jumlah soal otomatis setiap kali aplikasi dimuat.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Seluruh arah arsitektur utama telah dikonfirmasi pada tahap klarifikasi sebelumnya. Implementasi akan dijalankan setelah rencana ini disetujui.

- **Mekanisme Pembaruan JSON (Dikonfirmasi)**: Bank soal disimpan di folder publik aplikasi dan dibaca melalui `fetch()` saat *runtime* (tanpa *cache* usang), sehingga berkas JSON dapat disunting, ditambah bertahap hingga 1.000 soal, atau diganti kapan saja tanpa perlu membangun ulang aplikasi.
- **Konsolidasi Bank Soal Awal (Dikonfirmasi)**: Seluruh 510 soal HOTS yang sudah dirancang (`142` TWK, `166` TIU termasuk figural SVG monokrom tajam, dan `202` TKP) digabungkan ke dalam satu berkas JSON eksternal terpadu.
- **Validasi Saat Pemuatan (Dikonfirmasi)**: Aplikasi menjalankan pemeriksaan struktur JSON, keutuhan skema opsi/poin, keamanan SVG figural, keunikan ID, serta kecukupan kuota subtes secara otomatis sebelum mengizinkan sesi ujian dimulai.

> [!NOTE]
> Dengan 510 soal tergabung (`142 TWK`, `166 TIU`, `202 TKP`), ambang kuota simulasi penuh CAT BKN (`30 TWK + 35 TIU + 45 TKP = 110 soal`) otomatis terpenuhi sehingga *passing grade* resmi (`65 / 80 / 166`) aktif tanpa perlu penyesuaian manual.

---

## 1. Overview & Core Concept

- **Apa yang Dilakukan**: Memutus ketergantungan *compile-time* antara antarmuka Simulasi CAT BKN dengan data bank soal. Saat dibuka, aplikasi mengambil berkas JSON eksternal dari folder publik, memvalidasi integritas setiap butir soal secara ketat, memulihkan progres ujian tersimpan (bila ada) secara aman, lalu menyajikan ringkasan validasi dan kesiapan ujian di lobi peserta.
- **Target Pengguna**: Peserta latihan SKD CPNS yang membutuhkan simulasi CAT realistis serta pengelola/pembuat soal yang ingin menambah atau memperbaiki bank soal JSON secara independen hingga target 1.000 soal.
- **Nilai Utama**: Pemeliharaan bank soal menjadi sepenuhnya terpisah dari kode antarmuka (*zero-rebuild updates*), terhindar dari galat senyap akibat kesalahan ketik JSON, dan langsung menyediakan 510 butir soal siap uji sejak pemuatan pertama.

---

## 2. User Experience & Visual Design

### Alur Pengguna (Zero-State hingga Selesai)

1. **Pemuatan & Validasi Awal**: Saat aplikasi dibuka, layar menampilkan panel pemuatan institusional ringkas sembari mengunduh berkas JSON eksternal dengan parameter anti-cache dan menjalankan validator struktur.
2. **Pemulihan Progres Aman**: Jika validasi berhasil dan terdapat sesi ujian aktif atau laporan hasil di penyimpanan lokal peramban, aplikasi mencocokkan daftar ID soal tersimpan terhadap bank soal terbaru sebelum memulihkan sesi ujian atau laporan skor.
3. **Lobi Peserta & Status Bank Soal**:
   - Lobi menampilkan identitas aplikasi resmi, pengisian data peserta (atau isi otomatis peserta uji), serta panel status bank soal eksternal yang tervalidasi: jumlah total soal (`510`), rincian per subtes (`TWK: 142`, `TIU: 166`, `TKP: 202`), status format simulasi (`Format Penuh 110 Soal` atau `Latihan Parsial` jika bank kurang dari kuota), serta tombol **Muat Ulang Bank Soal** untuk langsung membaca ulang berkas JSON setelah disunting tanpa me-refresh halaman secara paksa.
   - Jika berkas JSON mengandung catatan minor (misalnya subtes belum mencapai kuota 110 soal namun tetap valid), ditampilkan peringatan informatif non-blokir beserta label teks eksplisit.
4. **Penanganan Galat Terstruktur (Error Boundary Bank Soal)**:
   - Jika berkas JSON gagal diunduh, tidak valid sintaksnya, memiliki ID ganda, poin TKP tidak lengkap `1..5`, atau opsi TWK/TIU tidak memiliki tepat satu kunci bernilai `5`, aplikasi **tidak menggunakan data tiruan tersembunyi** melainkan menampilkan layar diagnostik terstruktur berisi daftar butir bermasalah (ID, nomor indeks, dan alasan gagal) disertai tombol **Coba Muat Ulang**.
5. **Ruang Ujian & Laporan Hasil**: Tata letak dua zona khas CAT BKN tetap konsisten: zona kiri/utama menampilkan stem soal, diagram SVG figural tajam, dan opsi A–E; zona kanan/samping menampilkan peta navigasi nomor soal 1–110 serta pengatur ukuran teks; diakhiri layar evaluasi skor dan pembahasan per butir.

### Identitas Visual & Tata Letak

- **Arah Estetika**: Utilitarian institusional BKN — bersih, tegas, bebas dekorasi berlebihan, dan fokus pada keterbacaan naskah soal HOTS berdurasi 100 menit.
- **Palet Warna & Atmosfer (60-30-10)**:
  - *60% Kanvas Netral*: Latar terang `#F4F6F9` dan permukaan kartu putih `#FFFFFF` dengan garis pemisah tipis `#E2E8F0`.
  - *30% Struktur Institusional*: Biru dongker BKN (`#0B2A5B`) untuk tajuk ujian, kontrol aktif, dan tombol aksi utama.
  - *10% Aksen Semantik Dual-Coded*: Amber (`#F59E0B` / `#D97706`) untuk penanda ragu/peringatan kuota, Hijau zamrud (`#059669`) untuk status valid/lulus/terjawab, dan Merah (`#DC2626`) untuk galat validasi atau sisa waktu kritis `< 5 menit`. Seluruh status selalu memadukan ikon/simbol teks eksplisit (bukan perbedaan warna semata dan tanpa titik berkedip dekoratif).
- **Tipografi & Hierarki**: `Plus Jakarta Sans` untuk judul dan teks naskah soal berjarak baris nyaman, dipadukan dengan `IBM Plex Mono` (`tabular-nums`) untuk penghitung waktu mundur, nomor soal, jumlah bank soal, dan rincian skor passing grade agar angka tidak bergeser.

---

## 3. Key Product Decisions & Trade-Offs

- **Keputusan 1: Pengambilan Runtime via `fetch()` vs Impor Statis Bundler**
  - *Pendekatan Terpilih*: Memindahkan berkas JSON ke folder publik aplikasi dan mengambilnya secara asinkron saat runtime dengan `cache: 'no-store'`.
  - *Mengapa*: Impor statis menanamkan seluruh JSON ke dalam bundel JavaScript hasil kompilasi sehingga berkas tidak bisa diperbarui secara terpisah dan membengkakkan ukuran bundel utama seiring pertumbuhan menuju 1.000 soal.
  - *Alternatif yang Dipertimbangkan*: Membiarkan impor statis atau memisah JSON per subtes. Pemuatan satu berkas terpadu di folder publik jauh lebih mudah dikelola saat pengguna menyunting atau menyalin batch JSON baru sewaktu-waktu.

- **Keputusan 2: Validasi Ketat (Fail-Fast Diagnostik) vs Penyaringan Diam-Diam**
  - *Pendekatan Terpilih*: Memvalidasi seluruh array JSON saat dimuat dan menghentikan akses ujian dengan laporan galat spesifik bila ditemukan kerusakan skema, duplikasi ID, atau aturan poin yang melanggar standar BKN.
  - *Mengapa*: Dalam simulasi penilaian berbobot (TWK/TIU `5`/`0` dan TKP `1–5`), satu opsi keliru dapat merusak keakuratan skor dan *passing grade*. Diagnostik eksplisit membantu pengelola langsung mengetahui baris/ID mana yang perlu diperbaiki.
  - *Alternatif yang Dipertimbangkan*: Mengabaikan soal rusak secara diam-diam. Cara tersebut berisiko menyembunyikan bug data hingga ujian berlangsung.

- **Keputusan 3: Komposisi 510 Soal HOTS Terpadu & Keamanan SVG**
  - *Pendekatan Terpilih*: Menggabungkan seluruh 510 soal (`142 TWK`, `166 TIU`, `202 TKP`) ke berkas eksternal dengan tetap menjaga sanitasi/validasi elemen SVG figural (hanya menerima markup `<svg>` aman tanpa skrip/event handler inline).
  - *Mengapa*: Menghadirkan pengalaman simulasi SKD 110 soal yang nyata sejak awal sekaligus melindungi aplikasi dari markup SVG rusak atau tidak aman saat berkas JSON diperbarui secara eksternal.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Diagram Arsitektur & Alur Data

```
┌────────────────────────────────────────────────────────────────────┐
│                    Folder Publik (Eksternal App)                   │
│       Berkas JSON Bank Soal (510 -> hingga 1.000 soal HOTS)        │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ fetch(..., { cache: 'no-store' })
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│               Layanan Pemuatan & Validasi Bank Soal                │
│  1. Cek respons HTTP & parsing JSON                                │
│  2. Validasi skema: id unik, subtes, kategori, kesulitan, 5 opsi   │
│  3. Validasi aturan skor BKN (TWK/TIU: 1x5 & 4x0 | TKP: 1..5 unik) │
│  4. Cek keamanan SVG figural & hitung kuota subtes (30/35/45)      │
└───────────────────┬─────────────────────────────┬──────────────────┘
                    │ Valid                       │ Gagal / Malformed
                    ▼                             ▼
┌────────────────────────────────────┐  ┌────────────────────────────┐
│      Kontroler Aplikasi Utama      │  │   Layar Diagnostik Galat   │
│  • Pulihkan sesi localStorage aman │  │  • Daftar ID/indeks gagal  │
│  • Komposisi 110 soal berimbang    │  │  • Tombol Muat Ulang JSON  │
└─────────┬──────────────────────────┘  └────────────────────────────┘
          │
          ▼
┌───────────────────┐    ┌───────────────────────┐    ┌──────────────┐
│   Layar Lobi      │───▶│  Ruang Ujian CAT      │───▶│ Layar Skor   │
│  • Ringkasan bank │    │  • Soal + SVG Figural │    │  • Subtes PG │
│  • Muat ulang JSON│    │  • Peta 110 nomor     │    │  • Pembahasan│
└───────────────────┘    └───────────────────────┘    └──────────────┘
```

### Model Data & State

- **Entitas Soal Eksternal**: Setiap objek dalam array JSON memuat `id` unik (format `TWK-XX`, `TIU-XX`, `TKP-XX`), `subtes` (`TWK | TIU | TKP`), `kategori` sesuai kisi-kisi KepmenPANRB, `kesulitan` (`mudah | sedang | sulit`), `pertanyaan`, `svgGambar` opsional untuk figural TIU bergaya garis monokrom `#1e293b`, `opsi` berisi tepat 5 pilihan `A–E` lengkap dengan `poin`, serta `pembahasan`.
- **State Pemuatan Bank Soal**: Dikelola sebagai state diskriminan (`loading` | `ready` | `error`) di tingkat aplikasi utama agar tidak terjadi kondisi balapan (*race condition*) saat memulihkan progres ujian tersimpan di peramban sebelum daftar soal selesai divalidasi.
- **Laporan Validasi (`BankValidationResult`)**: Menyimpan daftar soal terparsing, peta pencarian cepat berbasis ID, ringkasan jumlah per subtes dan tingkat kesulitan, status pemenuhan kuota simulasi penuh (`>= 30 TWK`, `>= 35 TIU`, `>= 45 TKP`), serta daftar rincian kesalahan terstruktur bila validasi gagal.

### Pemetaan Interaksi & Strategi Pengujian

- **Muat Ulang Bank Soal Langsung**: Menekan tombol muat ulang di lobi atau di layar galat memicu pengambilan ulang berkas JSON eksternal, menjalankan ulang seluruh validasi, dan memperbarui statistik lobi secara langsung tanpa me-*reset* aplikasi secara kasar.
- **Integritas Sesi Tersimpan**: Saat bank soal berubah setelah penyuntingan eksternal dan ID soal pada sesi lama tidak lagi ditemukan, sesi lama dibersihkan secara aman dan pengguna diarahkan ke lobi yang segar agar tidak muncul soal kosong.
- **Rencana Verifikasi**:
  - Pengujian unit terotomatisasi untuk memverifikasi keabsahan seluruh 510 butir soal JSON, aturan bobot skor, deteksi ID duplikat, penolakan skema/poin cacat, serta pemeriksaan SVG figural.
  - Verifikasi kompilasi, *lint*, dan inspeksi langsung di peramban untuk memastikan pemuatan asinkron dari folder publik, tampilan lobi 510 soal, alur mulai ujian 110 soal penuh, perenderan SVG figural, serta penangkapan kondisi galat saat JSON bermasalah berjalan mulus.
