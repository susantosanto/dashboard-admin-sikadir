# Rencana Pembuatan Dashboard Developer (Versi Desktop)

## 🔥 UPDATE: REVISI STRATEGI & ARSITEKTUR SKALABILITAS (MASTER CONTROLLER PATTERN)

Berdasarkan evaluasi skalabilitas, rencana ini diperbarui untuk memisahkan manajemen kode dari data konfigurasi sekolah.

### 1. Konsep "Master Controller" (Pemisahan Wadah)
Untuk mengatasi keterbatasan manajemen file dan stabilitas kode saat jumlah sekolah bertambah, kita akan menggunakan arsitektur terpisah:

- **Wadah Baru (Master Registry)**: 
  - Akan dibuat **Spreadsheet Baru** bernama `MASTER_ADMIN_DB`.
  - Spreadsheet ini berfungsi sebagai **Registry Pusat**. Tidak menyimpan data absensi, tapi menyimpan daftar sekolah (`NPSN` | `Nama Sekolah` | `Spreadsheet_ID` | `Status`).
  - **Dashboard Developer** akan dibangun di atas Spreadsheet Master ini (Bound Script) atau sebagai Standalone Script yang mengakses Master ini.

### 2. Solusi Skalabilitas Code.js (Dynamic Registry)
Masalah stabilitas kode saat menangani banyak sekolah diselesaikan dengan mengubah metode *Hardcoded Registry* menjadi *Dynamic Registry*.

- **BEFORE (Hardcoded):**
  - `Code.js` berisi object raksasa `const SCHOOL_REGISTRY = { '20201': 'ID_1', '20202': 'ID_2', ... }`.
  - **Masalah:** Perlu edit kode & redeploy setiap tambah sekolah. File menjadi berat.

- **AFTER (Dynamic Lookup):**
  - `Code.js` aplikasi utama **TIDAK** menyimpan daftar sekolah.
  - Saat request masuk (`doGet`), script utama akan:
    1. Cek **CacheService** (Memori cepat).
    2. Jika tidak ada, cari NPSN di **Spreadsheet Master**.
    3. Ambil `Spreadsheet_ID` target.
    4. Buka database sekolah tersebut.
  - **Hasil:** Satu deployment `Code.js` bisa menangani **ribuan sekolah** tanpa perlu diubah kodenya.

### 3. Struktur Project Dashboard
Dashboard Developer akan menjadi entitas terpisah dari Aplikasi Absensi User.

- **Project A (Aplikasi User - Mobile):**
  - Fokus: Absensi, GPS, Foto.
  - Sumber Data: Membaca `MASTER_ADMIN_DB` untuk routing, menulis ke `DB_SEKOLAH_X`.
  
- **Project B (Dashboard Developer - Desktop):**
  - Fokus: CRUD Sekolah Baru, Monitoring, Analytics Global.
  - Lokasi: Script baru yang terhubung ke `MASTER_ADMIN_DB`.
  - Fitur Utama: Form "Tambah Sekolah Baru" yang otomatis membuat Spreadsheet Database baru, menyalin template, dan mencatat ID-nya ke Master Registry.

### 4. Kesimpulan Rencana Teknis
1. **Buat Spreadsheet Master** (`MASTER_ADMIN_DB`).
2. **Migrasi Registry**: Pindahkan data dari `SCHOOL_REGISTRY` di `Code.js` ke sheet di Master DB.
3. **Refactor Code.js**: Ubah logika `SCHOOL_REGISTRY` menjadi fungsi lookup dinamis (`getSchoolConfig(npsn)`).
4. **Bangun Dashboard**: Buat UI Dashboard di Project B untuk mengelola Master DB tersebut.

### 5. Analisis Dampak Performa (Performance Impact)
Peralihan dari *Hardcoded* ke *Dynamic Registry* (Spreadsheet) menimbulkan pertanyaan mengenai kecepatan load data.

- **Isu:** Membaca Spreadsheet (`SpreadsheetApp.openById`) membutuhkan waktu sekitar **0.5 - 1.5 detik**, sedangkan membaca variabel hardcoded adalah **instan (0 detik)**.
- **Dampak:** User mungkin merasakan loading awal sedikit lebih lama saat pertama kali membuka aplikasi (Cold Start).
- **Solusi Mitigasi (Caching Strategy):**
  Untuk memastikan aplikasi tetap cepat, kita akan menggunakan **CacheService**:
  1. **First Hit (Cold Start):** Script membaca Spreadsheet Master → Mengambil ID Database → Menyimpannya ke Cache (durasi 6 jam). (Durasi: ~1 detik).
  2. **Next Hits (Warm Start):** Script mengecek Cache → Menemukan ID → Langsung proses. (Durasi: ~0.01 detik, hampir setara hardcoded).
  
**Kesimpulan:** 
Penurunan performa hanya terjadi pada request pertama setiap beberapa jam (saat cache expired). Keuntungan fleksibilitas (menambah sekolah tanpa edit kode/redeploy) jauh lebih berharga daripada delay 1 detik yang jarang terjadi tersebut.

### 6. Klarifikasi Fitur Manajemen Data (NPSN, Guru, Config)
Apakah Dashboard Developer memiliki fitur untuk mengelola NPSN, Data Guru, dan Config di setiap spreadsheet sekolah? **Jawabannya: YA**, dengan rincian implementasi sebagai berikut:

#### A. Manajemen NPSN (Global Registry) - [FITUR UTAMA]
- **Status:** **Full Control (CRUD)**.
- **Fungsi:** Dashboard ini adalah satu-satunya pintu gerbang untuk mendaftarkan NPSN baru.
- **Kapabilitas:**
  - **Create:** Generate Spreadsheet Database baru dari template & daftarkan NPSN ke Master DB.
  - **Update:** Mengganti ID Spreadsheet jika file lama rusak/hilang.
  - **Suspend:** Mematikan akses sekolah tertentu (misal: menunggak pembayaran) tanpa menghapus datanya.

#### B. Manajemen Data Config (Per Sekolah) - [FITUR REMOTE]
- **Status:** **Remote Read/Write**.
- **Mekanisme:** Dashboard memiliki fitur "Config Editor". Saat Developer memasukkan NPSN target, script akan *fetch* data dari sheet `config` sekolah tersebut dan menampilkannya di form dashboard.
- **Kegunaan:** Membantu sekolah yang gaptek/kesulitan setting koordinat GPS atau jam kerja. Developer bisa "menginjeksi" settingan yang benar dari jarak jauh tanpa perlu meminta akses login atau membuka file spreadsheet mereka.

#### C. Manajemen Data Guru (Per Sekolah) - [FITUR FULL CONTROL]
- **Status:** **Full Control (CRUD)**.
- **Fungsi:** Dashboard Developer memiliki akses penuh untuk mengelola data guru di setiap sekolah, mengambil alih fungsi manajemen yang biasanya ada di `Database_Admin_Script.js`.
- **Kapabilitas:**
  - **Create:** Menambahkan guru baru ke database sekolah tertentu langsung dari dashboard pusat.
  - **Read:** Melihat daftar lengkap guru, NIP, Jabatan, Device ID, dan status lainnya.
  - **Update:** Mengedit profil, reset password, reset device ID, ubah jabatan, dan perbaikan data.
  - **Delete:** Menghapus data guru dari database sekolah jika diperlukan.
- **Tujuan:** Memberikan kendali penuh kepada developer untuk manajemen data tanpa harus membuka file spreadsheet sekolah satu per satu, serta memudahkan support teknis total.

---

## Konsep Arsitektur dan URL
Aplikasi SIKADIR akan menggunakan pendekatan arsitektur terdistribusi dengan deployment Apps Script khusus untuk dashboard developer. Konsepnya sebagai berikut:

- **Deployment Terpisah untuk Dashboard Developer**: Akan dibuat deployment Apps Script baru khusus untuk dashboard developer, terpisah dari aplikasi utama
- **Dashboard Developer**: Memiliki URL khusus dengan login terpisah untuk developer (contoh: `https://script.google.com/macros/s/[DEV_DASHBOARD_DEPLOYMENT_ID]/exec`)
- **Akses ke Semua Sekolah**: Dashboard developer akan memberikan akses untuk memonitor semua sekolah yang terdaftar dalam sistem

### Struktur URL untuk Dashboard
- **Dashboard Developer**: Memiliki URL deployment terpisah (`https://script.google.com/macros/s/[DEV_DEPLOYMENT_ID]/exec`), dengan login berbasis akun developer (satu akun untuk mengakses semua sekolah)
- **Satu Dashboard untuk Semua Sekolah**: Dashboard developer akan menampilkan data dan monitoring untuk semua sekolah yang terdaftar
- **Multi-Deployment Approach**: Dashboard developer akan memiliki deployment Apps Script-nya sendiri, terpisah dari aplikasi utama

## Tujuan
Merancang dan mengimplementasikan dashboard developer penting untuk aplikasi absensi guru yang hanya ditampilkan dalam versi desktop/PC:
1. Dashboard Developer: Untuk monitoring kinerja dan error aplikasi dari semua sekolah
2. Dashboard Developer: Untuk menambahkan database sekolah baru ke dalam sistem
3. Dashboard Developer: Menampilkan tampilan yang modern, profesional, elegan dan minimalis

## 1. Dashboard Developer (Khusus Desktop/PC)

### Penjelasan Umum
Dashboard ini adalah antarmuka khusus untuk developer/pengembang aplikasi yang hanya bisa diakses melalui komputer/laptop. Digunakan untuk memonitor kinerja aplikasi dari semua sekolah dan menambahkan sekolah-sekolah baru ke dalam sistem.

### Fitur-Fitur Lengkap dan Penjelasan:

#### a. Monitoring Kinerja 
- **Spreadsheet Health Check**
  - Memonitor ukuran file dan jumlah sel (Cell Count) setiap database sekolah.
  - Peringatan dini jika spreadsheet mendekati batas 10 juta sel.
  - Deteksi spreadsheet yang "lambat" saat dibuka.
utions).
**Response Time Latency**
  - Grafik latensi rata-rata request `doGet` dan `doPost` secara global.
  - Identifikasi jam-jam dengan latensi tinggi (bottleneck).


- **Error Grouping & Aggregation**
  - Mengelompokkan error yang sama (misal: "ScriptError: Timeout") agar log tidak banjir.
  - Menampilkan frekuensi kejadian error tertentu.

- **Status Manajemen Error**
  - Menandai error sebagai "Open", "Investigating", "Resolved", atau "Ignored".
  - Assign error ke developer tertentu (jika tim > 1).
is menyalin Template Spreadsheet Master ke folder baru.
  - **Auto-Register**: Menambahkan entry ke `SCHOOL_REGISTRY` (jika menggunakan database dinamis/Script Properties).

- **School Status Toggle (Suspend/Active)**
  - Saklar untuk mematikan akses aplikasi bagi sekolah tertentu (misal: belum bayar langganan/maintenance).
  - Menampilkan pesan khusus "Sekolah Dinonaktifkan" saat user login.
Subscription & Plan Management (Opsional)**
  - Mengatur paket fitur per sekolah (Basic/Premium).
  - Tanggal kadaluarsa layanan.

#G F
- **Feature Toggles (Saklar Fitur)**
  - Mengaktifkan/mematikan fitur tertentu secara global atau pe
t/modal) yang muncul di aplikasi semua guru.
  - Contoh: "Update Sistem jam 22:00 WIB. Mohon selesaikan aktivitas."

#### e. Database & Storage Maintenance
- **Photo Storage Analyzer**
  - Vissus otomatis atau review manual.

- **Data Archiving Tool**
  - Fitur untuk mengarsipkan data absensi lama (misal: > 1 tahun) ke spreadsheet terpisah (Archive Spreadsheet).
  - Menjaga performa spreadsheet utama tetap ringan.

#### f. Security & Audit Trails
-*
- **Admin List Viewer**
  - Melihat daftar akun yang memiliki akses Admin/Kepala Sekolah di setiap sekolah.
  - Deteksi akun admin yang mencurigakan.

#### g. Developer Tools & Utilities
- **API Endpoint Tester**
  - Editor visual untuk mengubah mapping NPSN -> Spreadsheet ID (menggantikan hardcode `SCHOOL_REGISTRY` di masa depan).

- **JSON Viewer/Formatter**

- **Retention Cohort**
  - Seberapa sering guru kembali menggunakan aplikasi setiap hari/minggu.
- **Peak Load Analysis**
  - Grafik beban server per jam untuk mengetahui waktu tersibuk (biasanya  yang menggunakan sistem.

# - Lebar layar penuh untuk kemudahan navigasi
  - Menu sidebar di sebelah kiri untuk akses cepat ke semua fitur
  - Tabel data besar dengan kolom-kolom yang bisa diurutkan dan difilter
  - Grafik dan ringkasan dalam ukuran besar untuk kemudahan membaca

- **Notifikasi penting

- **Form Input yang Mudah**i (misalnya format NPSN/Spreadsheet ID)
 dengan efek visual
  - Pemberitahuan jika operasi berhasil/gagal (SweetAlert)
  - Warning jika ada data yang tidak valid
  - Alert untuk hal-hal penting (kesalahan kritis)
- **Desain Modern, Profesional, Elegan dan Minimalis**
ut dan profesional (dark mode/light mode opsional)
  - Glassmorphism dan efek visual modern yang elegan
  - Responsive design yang optimal untuk layar besar


[k[ ] Evaluasi kebutuhan nyata untuk dashboard developer
- [ ] Desain arsitektur deployment terpisah
- [ ] Buat blueprint untuk UI/UX dashboard developer
ard Developer
- [ ] Implementasikan sistem monitoring kinerja aplikasi
- [ ] Implementasikan sistem monitoring error
- [ ] Implementasikan analisis penggunaan aplikasi
- [ ] Implementasikan fitur "Health Check" (Spreadsheet limit, Quota)
- [ ] Implementasikan fitur debugging

- [ ] Gabungkan semua komponen
- [ ] Lakukan testing menyeluruh
- [ ] Perbaiki masalah kinerja
- [ ] Dokumentasikan penggunaan
## KAkses ke Semua Sekolah**: Dashboard developer akan mengakses data dari semua sekolah melalui SCHOOL_REGISTRY
- **Frontend Khusus**: Dashboard developer akan memiliki file HTML/CSS/JS-nya sendiri yang dioptimalkan untuk fungsinya
### Lokasi Kode dan Implementasi
khusus (misalnya DevDashboard.html) dengan backend Apps Script terpisah
### Akses Dashboard
- **Dashboard Developer**: Melalui URL deployment khusus dengan login developer terpusat
- **URL Akses Developer**: `https://script.google.com/macros/s/[DEV_DEPLOYMENT_ID]/exec`


- Pembatasan akses ke Apps Script deployment (hanya user terotentikasi)

## Penjadwalan
- Es
## Kriteria Keberhasilan
- Dashboard developer dapat diakses melalui URL terpisah dengan login developer terpusat
- Dastem monitoring berfungsi untuk semua sekolah
- Tampilan dashboard modern, profesional, elegan dan minimalis
- Fitur manajemen sekolah berfungsi dengan baik
