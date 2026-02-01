# Langkah-Langkah Persiapan Implementasi Dashboard Admin

Dokumen ini berisi langkah-langkah manual yang perlu disiapkan sebelum memulai implementasi skrip untuk dashboard admin.

## 1. Pembuatan dan Konfigurasi Spreadsheet Master

1.  **Buat Spreadsheet Baru:**
    - Buka Google Drive dengan akun yang akan digunakan untuk menjalankan script.
    - Buat Google Spreadsheet baru.
    - Beri nama spreadsheet tersebut `MASTER_ADMIN_DB`.
2.  **Ambil Spreadsheet ID:**
    - Salin Spreadsheet ID dari URL spreadsheet yang baru dibuat. Contoh:
      `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`
    - Simpan ID ini, karena akan digunakan dalam script.
3.  **Buat Sheet "registry":**
    - Ubah nama Sheet1 (default) menjadi `registry`.
4.  **Definisikan Header Kolom:**
    - Pada baris pertama sheet `registry`, buat header kolom sebagai berikut:

      | Kolom | Header         | Keterangan                                 |
      | :---- | :------------- | :----------------------------------------- |
      | A     | NPSN           | Nomor Pokok Sekolah Nasional (format teks) |
      | B     | Nama Sekolah   | Nama lengkap sekolah                       |
      | C     | Spreadsheet ID | ID dari spreadsheet database sekolah       |
      | D     | Status         | `Active` atau `Suspended`                  |
      | E     | Plan           | (Opsional) `Basic` / `Premium`             |
      | F     | Admin Email    | (Opsional) Email admin sekolah             |

5.  **Isi Data Sekolah (Migrasi dari Code.js):**
    - Salin data sekolah yang ada di `SCHOOL_REGISTRY` pada file `Code.js` ke dalam sheet `registry`.
    - **PENTING:** Pastikan format kolom NPSN adalah **Plain Text** agar angka 0 di depan tidak hilang.

    _Contoh Data Awal:_
    | NPSN | Nama Sekolah | Spreadsheet ID | Status |
    | :--- | :--- | :--- | :--- |
    | 20205293 | SDN Pasirhalang | 1-elR-0kxjBwsM4TatxDY-XIJBuy69hUY6zM3hMIlFwk | Active |
    | ... | ... | ... | ... |

## 2. Pembuatan Project Script untuk Dashboard Admin

1.  **Buka Script Editor:**
    - Di dalam Spreadsheet `MASTER_ADMIN_DB`, klik menu "Extensions" > "Apps Script".
    - Ini akan membuka tab baru dengan Google Apps Script editor.
2.  **Beri Nama Project:**
    - Beri nama project `SIKADIR_DASHBOARD_ADMIN`.
3.  **Simpan Script ID:**
    - Setelah project dibuat, klik icon Gear (Project Settings).
    - Salin **Script ID** dari project ini.

## 3. Setup Folder dan Konfigurasi Clasp (Lokal)

Agar kode Dashboard tidak tercampur dengan kode Aplikasi Absensi User, kita buat folder terpisah.

1.  **Buat Folder Lokal:**
    - Mundur satu level dari folder `app-absensi`.
    - Buat folder baru bernama `dashboard-admin`.

    _Struktur Folder:_

    ```text
    d:\programming\project\appscript\
    ├── app-absensi\          <-- Project A (Aplikasi User)
    └── dashboard-admin\      <-- Project B (Dashboard Admin)
    ```

2.  **Inisialisasi Clasp:**
    - Buka terminal/command prompt.
    - Masuk ke folder `dashboard-admin`:
      `cd d:\programming\project\appscript\dashboard-admin`
    - Login (jika belum): `clasp login`
    - Clone project script baru:
      `clasp clone <SCRIPT_ID_DASHBOARD_ADMIN>`

## 4. Langkah Selanjutnya

Setelah persiapan ini selesai, langkah berikutnya adalah:

1.  Membuat kode backend (`Code.js`) di folder `dashboard-admin` untuk CRUD ke Spreadsheet Master.
2.  Membuat tampilan frontend (`Dashboard.html`) untuk admin.
3.  Refactor `Code.js` di folder `app-absensi` agar membaca data dari Spreadsheet Master, bukan hardcoded object.
