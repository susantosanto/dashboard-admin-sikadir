# Analisis Sistem Pengumuman SIKADIR

## 📋 Ringkasan Eksekutif

**Status:** ⚠️ **SISTEM TIDAK BERFUNGSI** - Terdapat masalah kritis yang menghalangi notifikasi pengumuman ditampilkan di aplikasi absensi

---

## 🔍 Analisis Detail

### 1. **Dashboard Admin** - Sistem Pengiriman Broadcast

#### ✅ **BERFUNGSI**: Fungsi `sendGlobalBroadcast`

**Lokasi:** [`dashboard-admin/Code.js` (baris 521-552)](file:///d:/programming/project/appscript/dashboard-admin/Code.js#L521-L552)

**Cara Kerja:**

```javascript
function sendGlobalBroadcast(message) {
  // 1. Iterasi ke semua sekolah di registry
  for (let npsn in reg) {
    const ss = SpreadsheetApp.openById(reg[npsn]);
    const sheet = ss.getSheetByName('config');

    // 2. UPDATE SPREADSHEET:
    sheet.getRange('B10').setValue(message); // Isi pengumuman
    sheet.getRange('B11').setValue('ON'); // Status aktif
  }
}
```

**Trigger UI:** [`Dashboard.html` (baris 2372)](file:///d:/programming/project/appscript/dashboard-admin/Dashboard.html#L2372)

- Button "Kirim Broadcast" memanggil `google.script.run.sendGlobalBroadcast(msg)`
- ✅ Fungsi ini **BERHASIL** menulis ke database spreadsheet

---

### 2. **Aplikasi Absensi** - Sistem Pembacaan Data

#### ✅ **BERFUNGSI**: Fungsi `loadConfig`

**Lokasi:** [`app-absensi/Code.js` (baris 432-504)](file:///d:/programming/project/appscript/app-absensi/Code.js#L432-L504)

**Cara Kerja:**

```javascript
function loadConfig(ss, npsn) {
  const data = sheet.getRange('B1:B11').getDisplayValues();

  return {
    // ... konfigurasi lainnya ...
    infoPengumuman: data[9] && data[9][0] ? data[9][0] : '', // B10
    statusPengumuman: data[10] && data[10][0] ? data[10][0] : 'OFF', // B11
  };
}
```

- ✅ Fungsi ini **BERHASIL** membaca data dari B10 (isi) dan B11 (status)
- Data dikembalikan dalam objek `config`

---

### 3. **Aplikasi Absensi** - Sistem Penampilan UI

#### ✅ **BERFUNGSI**: Fungsi `renderAnnouncement`

**Lokasi:** [`app-absensi/Form.html` (baris 4911-4922)](file:///d:/programming/project/appscript/app-absensi/Form.html#L4911-L4922)

```javascript
function renderAnnouncement(config) {
  if (config && config.statusPengumuman === 'ON' && config.infoPengumuman) {
    const banner = document.getElementById('announcement-banner');
    const messageEl = document.getElementById('announcement-message');

    if (banner && messageEl) {
      messageEl.textContent = config.infoPengumuman;
      banner.style.display = 'flex';
      document.body.classList.add('has-announcement');
    }
  }
}
```

---

## ❌ **MASALAH KRITIS DITEMUKAN**

### **Masalah 1: Banner HTML TIDAK ADA**

- Fungsi `renderAnnouncement` mencari elemen dengan ID `announcement-banner`
- **HASIL PENCARIAN:** ❌ **TIDAK DITEMUKAN** di seluruh file `Form.html`
- **DAMPAK:** Fungsi tidak dapat menampilkan pengumuman karena elemen HTML tidak tersedia

### **Masalah 2: Fungsi `renderAnnouncement` TIDAK DIPANGGIL**

- **HASIL PENCARIAN:** ❌ Tidak ada kode yang memanggil `renderAnnouncement()` di seluruh file
- **DAMPAK:** Meskipun data sudah dibaca dari spreadsheet, fungsi penampilan tidak pernah dieksekusi

### **Masalah 3: Data Config TIDAK TERSIMPAN**

- **HASIL PENCARIAN:** ❌ Tidak ditemukan variabel global `appData` atau `window.CONFIG`
- Data yang dibaca oleh `loadConfig` tidak disimpan untuk digunakan oleh `renderAnnouncement`

---

## 🔧 Solusi yang Diperlukan

### **1. Tambahkan Elemen HTML Banner**

Perlu menambahkan banner di `Form.html` dengan struktur:

```html
<div id="announcement-banner" style="display:none;">
  <div id="announcement-message"></div>
  <button onclick="closeAnnouncement()">×</button>
</div>
```

### **2. Panggil Fungsi `renderAnnouncement` Setelah Login**

Perlu memanggil fungsi ini setelah data config dimuat:

```javascript
// Setelah login berhasil dan data dimuat
renderAnnouncement(schoolData.config);
```

### **3. Simpan Config ke Variabel Global**

Perlu menyimpan config agar bisa diakses:

```javascript
let appData = {
  config: null,
  teachers: null,
};

// Setelah load data
appData.config = loadedConfig;
appData.teachers = loadedTeachers;
```

---

## 📊 Diagram Alur Sistem

```mermaid
graph TB
    A[Admin Dashboard] -->|sendGlobalBroadcast| B[Spreadsheet B10/B11]
    B -->|loadConfig| C[Code.js Backend]
    C -->|Return config object| D[Form.html]
    D -->|renderAnnouncement| E[announcement-banner]

    style B fill:#4ade80
    style C fill:#4ade80
    style D fill:#fbbf24
    style E fill:#ef4444

    B -.->|✅ DATA TERTULIS| X1[infoPengumuman B10]
    B -.->|✅ DATA TERTULIS| X2[statusPengumuman B11]

    C -.->|✅ DATA TERBACA| Y1[config.infoPengumuman]
    C -.->|✅ DATA TERBACA| Y2[config.statusPengumuman]

    D -.->|❌ FUNGSI TIDAK DIPANGGIL| Z1[renderAnnouncement TIDAK DIEKSEKUSI]
    E -.->|❌ ELEMEN TIDAK ADA| Z2[announcement-banner TIDAK DITEMUKAN]
```

**Legenda:**

- 🟢 Hijau = Berfungsi dengan baik
- 🟡 Kuning = Perlu integrasi
- 🔴 Merah = Masalah kritis

---

## ✅ Kesimpulan

### **Backend (Code.js)**

- ✅ Pengiriman broadcast dari admin: **BERFUNGSI**
- ✅ Penyimpanan ke spreadsheet: **BERFUNGSI**
- ✅ Pembacaan dari spreadsheet: **BERFUNGSI**

### **Frontend (Form.html)**

- ❌ Elemen HTML banner: **TIDAK ADA**
- ❌ Pemanggilan fungsi render: **TIDAK ADA**
- ❌ Penyimpanan config global: **TIDAK ADA**

### **REKOMENDASI**

> **Sistem pengumuman secara backend sudah berfungsi sempurna, namun tidak akan terlihat oleh pengguna karena UI frontend belum diimplementasikan.**

Diperlukan penambahan:

1. HTML banner announcement
2. CSS styling untuk banner
3. Integrasi pemanggilan `renderAnnouncement` saat login berhasil
4. Penyimpanan config ke variabel global

---

**Tanggal Analisis:** 2026-02-05
**Versi Aplikasi:** SIKADIR v.2.1 (STABLE)
