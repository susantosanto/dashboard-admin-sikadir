# SIKADIR - Admin Management Console

<p align="center">
  <strong>Sebuah konsol manajemen berbasis web yang modern, elegan, dan profesional untuk aplikasi absensi SIKADIR.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Maintained-Yes-green.svg" alt="Maintained">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License">
  <img src="https://img.shields.io/badge/Platform-Google%20Apps%20Script-orange" alt="Platform">
  <img src="https://img.shields.io/badge/Frontend-HTML%2C%20CSS%2C%20JS-yellow" alt="Frontend">
</p>

<br>

<p align="center">
  <img src="https://raw.githubusercontent.com/user-attachments/assets/b8392150-f8f5-4467-872f-56961c022877" alt="SIKADIR Dashboard Blueprint" width="80%">
  <br>
  <em>Blueprint desain antarmuka SIKADIR yang modern dan informatif.</em>
</p>

---

## 🚀 Tentang Proyek Ini

**SIKADIR (Sistem Informasi Kehadiran)** Admin Console adalah pusat kendali untuk aplikasi absensi karyawan. Dibangun di atas platform Google Apps Script, dasbor ini dirancang untuk memberikan kemudahan bagi administrator atau personel HR dalam mengelola dan memonitor data kehadiran secara efisien.

Dengan antarmuka yang intuitif, bersih, dan visual yang menarik, SIKADIR Admin Console mengubah cara Anda berinteraksi dengan data absensi, dari yang rumit menjadi sangat mudah dipahami.

---

## ✨ Fitur Utama

- 📊 **Dashboard Interaktif:** Dapatkan ringkasan data absensi secara _real-time_ melalui kartu-kartu informatif: Total Karyawan, Hadir, Izin/Sakit, dan Alpa.
- 👀 **Monitoring Langsung:** Pantau aktivitas absensi karyawan (check-in & check-out) secara langsung dari satu halaman terpusat.
- 📈 **Analitik & Laporan:** Visualisasikan tren kehadiran dengan grafik modern. Analisis performa dan ekspor laporan bulanan atau periodik dengan mudah.
- 👥 **Manajemen Karyawan:** Tambah, edit, atau nonaktifkan data karyawan dengan cepat dan mudah.
- ⚙️ **Pengaturan Fleksibel:** Konfigurasikan parameter aplikasi seperti hari libur nasional, lokasi kantor yang diizinkan untuk absensi, dan jam kerja.
- 🎨 **Antarmuka Modern:** Desain yang dirancang mengikuti tren web modern 2026, memastikan pengalaman pengguna yang luar biasa bahkan untuk non-teknis.

---

## 🛠️ Teknologi yang Digunakan

Proyek ini dibangun dengan serangkaian teknologi yang andal dan mudah diakses:

- **Platform Inti:** [Google Apps Script](https://developers.google.com/apps-script)
- **Backend & Database:** Google Sheets & Google Drive
- **Frontend:** HTML5, CSS3, JavaScript
- **Prinsip Desain:** Modern UI/UX dengan fokus pada _Clarity_ & _Simplicity_
- **Development Tooling:** [Google Apps Script CLI (clasp)](https://github.com/google/clasp)

---

## 🏁 Memulai

Untuk menjalankan atau mengembangkan proyek ini di lingkungan lokal Anda, ikuti langkah-langkah berikut.

### Prasyarat

Pastikan Anda telah menginstal Node.js dan npm. Kemudian, instal `clasp` secara global.

```sh
npm install -g @google/clasp
```

### Instalasi & Deployment

1.  **Clone Repositori**

    ```sh
    git clone https://github.com/susantosanto/dashboard-admin-sikadir.git
    cd dashboard-admin-sikadir/dashboard-admin
    ```

2.  **Login ke Akun Google Anda**

    ```sh
    clasp login
    ```

3.  **Setup Proyek Apps Script**
    Jika Anda memulai dari awal, buat proyek baru yang terikat pada Google Sheet sebagai database.

    ```sh
    # Buat Google Sheet baru untuk database
    # Buat proyek Apps Script baru
    clasp create --title "SIKADIR Admin Dashboard" --parent <ID_GOOGLE_SHEET_ANDA>
    ```

    Atau, jika Anda ingin menimpa proyek yang sudah ada, gunakan `clone`.

    ```sh
    clasp clone <SCRIPT_ID_ANDA>
    ```

4.  **Push Perubahan**
    Setiap kali Anda membuat perubahan pada kode lokal, dorong ke proyek Apps Script Anda.

    ```sh
    clasp push
    ```

5.  **Deploy sebagai Aplikasi Web**
    Buka proyek di editor Apps Script, lalu klik `Deploy` > `New deployment` untuk mendapatkan URL aplikasi web Anda.

---

## 📜 Lisensi

Didistribusikan di bawah Lisensi MIT. Lihat `LICENSE` untuk informasi lebih lanjut.

---

## 📞 Kontak

Susanto - [@santo14](https://github.com/susantosanto) - susantosanto290687@gmail.com
