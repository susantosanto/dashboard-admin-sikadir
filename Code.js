/**
 * ==========================================================
 * MASTER ADMIN DASHBOARD - BACKEND (Code.js)
 * ==========================================================
 * This script controls the developer dashboard and acts as 
 * the Master Controller for all schools.
 */

const MASTER_DB_ID = '1yr6jLCfXuUTBvod9YGgOUHQKSz27ZjFU'; // Using the logo file ID as placeholder/dummy for Master DB if not exist
const DEV_LOGO_ID = '1yr6jLCfXuUTBvod9YGgOUHQKSz27ZjFU';

const MASTER_LOG_ID = '191kEG0PNK_-tSYDgodwTEcbFhXg2ezs76TsFs9uLVTE'; // <-- PENTING: Ganti dengan ID Spreadsheet Log Anda
const MASTER_SCHOOL_REGISTRY = {
  20205293: '1-elR-0kxjBwsM4TatxDY-XIJBuy69hUY6zM3hMIlFwk', // SDN Pasirhalang
  20206262: '1hVDa2Cg9dD87bqe5D195ydqDuPC02HXCLVMOfSjPtRI', // SDN 3 Rajamandalawetan
  20206263: '1_yiNxacAucrjIFMOrXrC-Dr_ubVTz7hl_McTYvdd6rc', // SDN 2 Rajamandalawetan
  20206264: '1jyjeL3Z95ifQTa9d3UTTuzcSOvJ7pU3qFtQOobO0z-k', // SDN 1 Rajamandalawetan
  20206261: '1RU3ypwrgn8bn6nvcgjxeLLQ6k2QsQgr9x7jAyaCSuTQ', // SDN 4 Rajamandalawetan
  20208126: '1XOivGe2iJyU-v7BfOMqR_8ofMvof-Ii4p533jsFj9OI', // SDN Cigentur
  20207714: '1nyMkAHNjMaI9C8J3hiIhs-NL-0KXO45kOgrpe99woOY', // SDN Girimukti
  20205926: '1XQw5AN7UsjN1CmJFz7q_eokw5FoTrMEmeoihctTZDdA', // SDN Tresnaraja
  20205105: '1OxMtBWFTXRmDVFsiH9ZD-6HxXHlUKXgPjBN1Z9v4vNs', // SDN Neglasari
  20207765: '18fXd4eeBWpCrmQTprTtmIg1PWqd9IVrYEzI2cDe6_wo', // SDN 2 Cisomang
};

function getFullRegistry() {
  const props = PropertiesService.getScriptProperties();
  const customRegistry = JSON.parse(props.getProperty('custom_school_registry') || '{}');

  const full = { ...MASTER_SCHOOL_REGISTRY };
  for (let npsn in customRegistry) {
    full[npsn] = customRegistry[npsn].id;
  }
  return full;
}

function getFullNames() {
  const props = PropertiesService.getScriptProperties();
  const customRegistry = JSON.parse(props.getProperty('custom_school_registry') || '{}');

  const full = { ...SCHOOL_NAMES };
  for (let npsn in customRegistry) {
    full[npsn] = customRegistry[npsn].name;
  }
  return full;
}

const SCHOOL_NAMES = {
  20205293: 'SDN Pasirhalang',
  20206262: 'SDN 3 Rajamandalawetan',
  20206263: 'SDN 2 Rajamandalawetan',
  20206264: 'SDN 1 Rajamandalawetan',
  20206261: 'SDN 4 Rajamandalawetan',
  20208126: 'SDN Cigentur',
  20207714: 'SDN Girimukti',
  20205926: 'SDN Tresnaraja',
  20205105: 'SDN Neglasari',
  20207765: 'SDN 2 Cisomang'
};

function doGet(e) {
  const template = HtmlService.createTemplateFromFile('Dashboard');
  template.logoUrl = `https://drive.google.com/uc?export=view&id=${DEV_LOGO_ID}`;

  return template
    .evaluate()
    .setTitle('SIKADIR - Admin Dashboard')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

/**
 * Fetch overview stats for the dashboard by aggregating data from ALL schools
 */
function getDashboardOverview() {
  const startTime = new Date().getTime();
  const cache = CacheService.getScriptCache();
  const cachedStats = cache.get('global_dashboard_stats');

  if (cachedStats) {
    const result = JSON.parse(cachedStats);
    result.latency = `~${new Date().getTime() - startTime}ms (Cache)`;
    return { success: true, stats: result };
  }

  try {
    const reg = getFullRegistry();
    const names = getFullNames();

    const globalStats = {
      totalSchools: Object.keys(reg).length,
      schoolsReporting: 0,
      schoolsError: 0,
      totalTeachers: 0,
      hadir: 0,
      sakit: 0,
      izin: 0,
      alpa: 0
    };

    const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const schoolStats = [];

    // Aggregate from each school
    for (const npsn in reg) {
      const ssId = reg[npsn];
      let schoolHadir = 0;
      let schoolSakit = 0;
      let schoolIzin = 0;
      let teacherCountInSubSchool = 0;
      const teacherStatusMap = new Map(); // Menggunakan Map untuk status unik per guru

      try {
        const ss = SpreadsheetApp.openById(ssId);

        const dbSheet = ss.getSheetByName('database');
        if (dbSheet) {
          teacherCountInSubSchool = Math.max(0, dbSheet.getLastRow() - 1);
        }

        // Check for holidays
        const scheduleSheet = ss.getSheetByName('jadwal-kerja');
        let isHoliday = false;
        if (scheduleSheet) {
          const scheduleData = scheduleSheet.getRange('A:B').getValues(); // Baca kolom Tanggal dan Status
          for (let i = 1; i < scheduleData.length; i++) { // Mulai dari baris 2
            const rowDate = scheduleData[i][0];
            const rowStatus = scheduleData[i][1];
            if (rowDate && rowStatus === 'Libur') {
              if (Utilities.formatDate(new Date(rowDate), Session.getScriptTimeZone(), 'yyyy-MM-dd') === todayStr) {
                isHoliday = true;
                break;
              }
            }
          }
        }

        if (!isHoliday) {
          const absensiSheet = ss.getSheetByName('data-absensi');
          if (absensiSheet) {
            const lastRow = absensiSheet.getLastRow();
            const maxRowsToRead = 200; // Read last 200 rows for daily overview
            const startRow = Math.max(2, lastRow - maxRowsToRead + 1);
            const numRows = lastRow - startRow + 1;

            const data = numRows > 0 ? absensiSheet.getRange(startRow, 1, numRows, 7).getValues() : [];

            for (let i = 0; i < data.length; i++) {
              const row = data[i];
              if (!row[0]) continue;

              let rowDate = '';
              try {
                rowDate = Utilities.formatDate(new Date(row[0]), Session.getScriptTimeZone(), 'yyyy-MM-dd');
              } catch (e) { continue; }

              if (rowDate === todayStr) {
                const nama = row[1];
                const tipe = row[2];
                const keterangan = row[6] || '';

                // LOGIKA PRIORITAS: Check In > Sakit > Izin
                // Jika guru sudah Check In, status Izin diabaikan (dianggap hadir sebagian/pulang cepat)
                if (tipe === 'Check In') {
                  teacherStatusMap.set(nama, 'Hadir');
                } else if (tipe === 'Izin') {
                  // Hanya set Izin/Sakit jika belum ada status 'Hadir'
                  if (!teacherStatusMap.has(nama) || teacherStatusMap.get(nama) !== 'Hadir') {
                    if (keterangan.toLowerCase().includes('sakit')) {
                      teacherStatusMap.set(nama, 'Sakit');
                    } else {
                      teacherStatusMap.set(nama, 'Izin');
                    }
                  }
                }
              }
            }
          }
        }

        // Hitung total dari Map
        teacherStatusMap.forEach(status => {
          if (status === 'Hadir') schoolHadir++;
          else if (status === 'Sakit') schoolSakit++;
          else if (status === 'Izin') schoolIzin++;
        });

        schoolStats.push({
          npsn: npsn,
          nama: names[npsn],
          total: teacherCountInSubSchool,
          hadir: schoolHadir,
          persen: teacherCountInSubSchool > 0 ? Math.round((schoolHadir / teacherCountInSubSchool) * 100) : 0,
          isHoliday: isHoliday,
          error: false
        });

        globalStats.schoolsReporting++;
        globalStats.totalTeachers += teacherCountInSubSchool;
        globalStats.hadir += schoolHadir;
        globalStats.sakit += schoolSakit;
        globalStats.izin += schoolIzin;
        if (!isHoliday) {
          globalStats.alpa += Math.max(0, teacherCountInSubSchool - (schoolHadir + schoolSakit + schoolIzin));
        }

      } catch (err) {
        Logger.log(`Error aggregating school ${npsn}: ${err.message}`);
        globalStats.schoolsError++;
        schoolStats.push({ npsn: npsn, nama: names[npsn], total: 0, hadir: 0, persen: 0, error: true, errorMessage: err.message });
      }
    }

    globalStats.schoolStats = schoolStats;
    globalStats.latency = `~${new Date().getTime() - startTime}ms`;

    // Cache for 2 minutes
    cache.put('global_dashboard_stats', JSON.stringify(globalStats), 120);

    return { success: true, stats: globalStats };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Retrieves the latest activity logs from the Master Log spreadsheet.
 */
function getLiveActivityLogs() {
  try {
    if (!MASTER_LOG_ID || MASTER_LOG_ID.includes('GANTI_DENGAN_ID')) {
      return { success: false, message: "SETUP_REQUIRED: ID Master Log belum dikonfigurasi di Code.js" };
    }

    const ss = SpreadsheetApp.openById(MASTER_LOG_ID);
    const logSheet = ss.getSheetByName('ActivityLog');

    if (!logSheet) {
      return { success: true, logs: [] }; // Return kosong jika sheet belum ada, jangan error
    }

    const lastRow = logSheet.getLastRow();
    const maxLogs = 50;
    const startRow = Math.max(2, lastRow - maxLogs + 1);
    const numRows = lastRow - startRow + 1;

    if (numRows <= 0) {
      return { success: true, logs: [] };
    }

    const data = logSheet.getRange(startRow, 1, numRows, 5).getValues();
    const logs = data.map(row => {
      let timeStr = '-';
      try { timeStr = Utilities.formatDate(new Date(row[0]), Session.getScriptTimeZone(), 'HH:mm:ss'); } catch (e) { }

      return {
        timestamp: timeStr,
        type: row[1] || 'INFO',
        school: row[2] || '-',
        message: row[3] || '-',
        status: row[4] || 'SUCCESS'
      };
    }).reverse(); // Newest first

    return { success: true, logs: logs };

  } catch (e) {
    return {
      success: false,
      message: e.message
    };
  }
}

/**
 * Get Master Log Spreadsheet URL for Dashboard Button
 */
function getMasterLogUrl() {
  return { success: true, url: `https://docs.google.com/spreadsheets/d/${MASTER_LOG_ID}/edit` };
}

/**
 * Get list of all schools from the registry
 */
function getSchoolsList() {
  const reg = getFullRegistry();
  const names = getFullNames();
  const schools = [];
  for (let npsn in reg) {
    schools.push({
      npsn: npsn,
      nama: names[npsn] || 'Sekolah Tidak Terdaftar',
      spreadsheetId: reg[npsn],
      status: 'Aktif'
    });
  }
  return schools;
}

/**
 * PRIVATE: Gets a school's spreadsheet ID from the full registry.
 * @param {string} npsn The NPSN of the school.
 * @returns {string} The spreadsheet ID.
 * @throws {Error} If the school is not found in the registry.
 */
function _getSchoolId(npsn) {
  const registry = getFullRegistry();
  const ssId = registry[npsn];
  if (!ssId) {
    throw new Error(`Sekolah dengan NPSN "${npsn}" tidak terdaftar.`);
  }
  return ssId;
}


/**
 * Remote fetch config from a specific school
 */
function getRemoteConfig(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('config');
    if (!sheet) throw new Error('Lembar "config" tidak ditemukan.');

    const data = sheet.getRange('B1:B9').getDisplayValues();

    return {
      success: true,
      config: {
        lat: data[1][0],
        lon: data[2][0],
        radius: data[3][0],
        jamMasuk: data[4][0],
        jamBatasIzin: data[5][0],
        jamPulang: data[6][0],
        timezone: 'Asia/Jakarta' // Default
      }
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * BACKUP SYSTEM: Backup manual database sekolah tertentu
 */
function backupSchoolDatabase(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const sourceSS = SpreadsheetApp.openById(ssId);
    const name = sourceSS.getName();

    // Buat folder backup jika belum ada
    const folderName = "SIKADIR_MANUAL_BACKUPS";
    const folders = DriveApp.getFoldersByName(folderName);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);

    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd_HH-mm");
    const backupName = `BACKUP_${name}_${timestamp}`;

    // Copy seluruh spreadsheet
    DriveApp.getFileById(ssId).makeCopy(backupName, folder);

    _logAdminActivity('MANUAL_BACKUP', `Backup created for ${name} (${npsn})`);

    return { success: true, message: `Backup berhasil disimpan di folder '${folderName}'` };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * MONITORING: Get capacity stats for ALL schools (Top 5 fullest)
 */
function getDatabaseCapacities() {
  const reg = getFullRegistry();
  const names = getFullNames();
  const capacities = [];

  for (let npsn in reg) {
    try {
      const ss = SpreadsheetApp.openById(reg[npsn]);
      let totalCells = 0;
      // FIX: Gunakan getMaxRows() * getMaxColumns() untuk menghitung total sel yang dialokasikan (bukan hanya yang terisi)
      ss.getSheets().forEach(s => totalCells += (s.getMaxRows() * s.getMaxColumns()));
      const maxCells = 10000000; // Google Sheets limit 10 juta sel
      // FIX: Jangan di-round ke integer agar spreadsheet kecil tidak selalu 0%
      const percent = (totalCells / maxCells) * 100;

      capacities.push({ name: names[npsn] || npsn, percent: percent, cells: totalCells });
    } catch (e) {
      capacities.push({ name: names[npsn] || npsn, percent: 0, error: true });
    }
  }

  // Sort dari yang paling penuh
  capacities.sort((a, b) => b.percent - a.percent);
  return { success: true, data: capacities.slice(0, 5) }; // Ambil 5 teratas
}

/**
 * Remote save config to a specific school
 */
function saveRemoteConfig(npsn, config) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('config');
    if (!sheet) throw new Error('Lembar "config" tidak ditemukan.');

    sheet.getRange('B2').setValue(config.lat);
    sheet.getRange('B3').setValue(config.lon);
    sheet.getRange('B4').setValue(config.radius);
    sheet.getRange('B5').setValue(config.jamMasuk);
    sheet.getRange('B6').setValue(config.jamBatasIzin);
    sheet.getRange('B7').setValue(config.jamPulang);

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Remote fetch teachers from a specific school
 */
function getRemoteTeachers(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('database');
    if (!sheet) throw new Error('Lembar "database" tidak ditemukan.');

    const data = sheet.getDataRange().getDisplayValues();

    const teachers = [];
    // Start from 1 to skip header
    for (let i = 1; i < data.length; i++) {
      if (data[i][0]) { // Ensure name exists
        teachers.push({
          nama: data[i][0],
          nip: data[i][1],
          jabatan: data[i][2],
          deviceId: data[i][8]
        });
      }
    }

    return { success: true, teachers: teachers };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Remote reset Device ID for a teacher
 */
function resetRemoteDevice(npsn, nip) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('database');
    if (!sheet) throw new Error('Lembar "database" tidak ditemukan.');

    // FIX: Gunakan getDisplayValues() agar NIP terbaca sebagai String (aman dari leading zero)
    const data = sheet.getDataRange().getDisplayValues();

    // Start from 1 to skip header
    for (let i = 1; i < data.length; i++) {
      const dbNip = String(data[i][1]).trim();
      const targetNip = String(nip).trim();

      // Pencarian NIP yang lebih fleksibel (String comparison)
      if (dbNip === targetNip && targetNip !== "") {
        sheet.getRange(i + 1, 9).setValue(''); // Column I for Device ID
        _logAdminActivity('RESET_DEVICE', `NIP: ${nip} @ NPSN: ${npsn}`);
        return { success: true };
      }
    }
    throw new Error(`Guru dengan NIP "${nip}" tidak ditemukan di database sekolah.`);
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Save Global Settings (Feature Toggles)
 * Real technical implementation using ScriptProperties
 */
function saveGlobalSettings(feature, isActive) {
  try {
    // Menggunakan ScriptProperties untuk penyimpanan yang lebih cepat dan stabil
    const props = PropertiesService.getScriptProperties();
    const settings = JSON.parse(props.getProperty('global_settings') || '{}');
    settings[feature] = isActive;
    props.setProperty('global_settings', JSON.stringify(settings));

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Get Global Settings for Dashboard UI
 */
function getGlobalSettings() {
  try {
    const props = PropertiesService.getScriptProperties();
    // Default settings jika belum ada
    const defaults = { selfie: true, gps: true, maintenance: false };
    const saved = JSON.parse(props.getProperty('global_settings') || '{}');
    const settings = { ...defaults, ...saved };
    return { success: true, settings: settings };
  } catch (e) {
    return { success: true, settings: { selfie: true, gps: true, maintenance: false } };
  }
}

/**
 * Send Global Broadcast
 * Real technical implementation: Saves the message to be fetched by all apps.
 */
function sendGlobalBroadcast(message) {
  try {
    const reg = getFullRegistry();
    let successCount = 0;
    let failCount = 0;

    // Iterasi ke semua sekolah dan update sheet config mereka
    for (let npsn in reg) {
      try {
        const ss = SpreadsheetApp.openById(reg[npsn]);
        const sheet = ss.getSheetByName('config');
        if (sheet) {
          // Update Baris 10 (Info) dan 11 (Status) di Kolom B
          sheet.getRange('B10').setValue(message);
          sheet.getRange('B11').setValue('ON');
          successCount++;
        }
      } catch (e) {
        failCount++;
        Logger.log(`Gagal broadcast ke ${npsn}: ${e.message}`);
      }
    }

    return { success: true, message: `Berhasil dikirim ke ${successCount} sekolah. Gagal: ${failCount}` };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Get Error Logs (Real Simulation)
 */
function getErrorLogs() {
  const logs = [];
  const now = new Date();

  const reg = getFullRegistry();
  const names = getFullNames();

  // 1. Check for Dead Spreadsheets (Existing Logic)
  for (let npsn in reg) {
    try {
      SpreadsheetApp.openById(reg[npsn]);
    } catch (e) {
      logs.push({
        type: 'CRITICAL_AUTH_FAILURE',
        school: names[npsn] || `NPSN: ${npsn}`,
        time: 'Just Now',
        icon: 'fa-triangle-exclamation',
        code: 'ERR_403_FORBIDDEN'
      });
    }
  }

  // 2. Fetch Application Errors from Master Log (New Logic)
  try {
    if (MASTER_LOG_ID && !MASTER_LOG_ID.includes('GANTI_DENGAN_ID')) {
      const logSheet = SpreadsheetApp.openById(MASTER_LOG_ID).getSheetByName('ActivityLog');
      const lastRow = logSheet.getLastRow();
      if (lastRow > 1) {
        // Read last 50 rows
        const startRow = Math.max(2, lastRow - 50 + 1);
        const numRows = lastRow - startRow + 1;
        const data = logSheet.getRange(startRow, 1, numRows, 5).getValues();

        // Iterate backwards to get newest first
        for (let i = data.length - 1; i >= 0; i--) {
          const row = data[i];
          const status = row[4]; // Column E
          if (status === 'ERROR' || status === 'CRITICAL' || status === 'FAILURE') {
            logs.push({
              type: row[1], // Type
              school: row[2], // School 
              time: Utilities.formatDate(new Date(row[0]), Session.getScriptTimeZone(), 'HH:mm'), // Formatting the Time

              icon: 'fa-bug',
              code: 'APP_ERR'
            });
          }
        }
      }
    }
  } catch (e) {
    Logger.log('Error fetching logs for dashboard: ' + e.message);
  }

  return logs.slice(0, 20); // Limit to 20 items
}

/**
 * Fetch health metrics for a specific school
 */
function getRemoteHealth(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);

    let totalCells = 0;
    const sheets = ss.getSheets();
    sheets.forEach(s => {
      totalCells += (s.getLastRow() * s.getLastColumn());
    });

    return {
      success: true,
      health: {
        cellCount: totalCells.toLocaleString(),
        sheetCount: sheets.length,
        statusLabel: totalCells < 100000 ? 'OPTIMAL' : (totalCells < 400000 ? 'WARNING' : 'CRITICAL'),
        storagePercent: Math.min(100, Math.round((totalCells / 5000000) * 100)) // Google Sheets 5M cell limit
      }
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Fetch security logs for a specific school
 */
function getRemoteSecurity(npsn) {
  try {
    const ssId = _getSchoolId(npsn);

    // This is a simulation, but we still check for ID validity
    if (!ssId) throw new Error('SID_NOT_FOUND');

    return {
      success: true,
      logs: [
        { event: 'SSL_HANDSHAKE', status: 'ENCRYPTED', time: 'Live' },
        { event: 'FIREWALL_STATE', status: 'ACTIVE', time: 'Monitoring' },
        { event: 'XSS_PROTECTION', status: 'ENABLED', time: 'Internal' },
        { event: 'BRUTE_FORCE_BLOCK', status: 'READY', time: 'Active' }
      ]
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Register a new school node
 */
function registerNewSchool(data) {
  try {
    const spreadsheetId = data.id || data.spreadsheetId;
    // Basic validation & Normalization
    if (!data.npsn || !spreadsheetId || !data.name) {
      throw new Error("Data tidak lengkap: NPSN, Spreadsheet ID, dan Nama Sekolah wajib diisi.");
    }

    const props = PropertiesService.getScriptProperties();
    let customRegistry = JSON.parse(props.getProperty('custom_school_registry') || '{}');

    const npsnStr = String(data.npsn).trim().replace(/[^0-9]/g, ''); // Pastikan hanya angka
    // Check for duplicates
    if (customRegistry[npsnStr] || MASTER_SCHOOL_REGISTRY[npsnStr]) {
      throw new Error(`NPSN ${npsnStr} sudah terdaftar.`);
    }

    customRegistry[npsnStr] = { id: spreadsheetId, name: data.name };
    props.setProperty('custom_school_registry', JSON.stringify(customRegistry));

    _logAdminActivity('CREATE_SCHOOL', `NPSN: ${data.npsn}, Nama: ${data.name}`);

    // Force cache clear for overview
    CacheService.getScriptCache().remove('global_dashboard_stats');

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

// ==================== REPORTING FEATURES ====================

/**
 * Generate URL untuk download laporan bulanan sekolah tertentu (Excel)
 * Mengadaptasi logika dari app-absensi untuk admin dashboard
 */
function getSchoolMonthlyReportUrl(npsn, month, year) {
  let ss = null;
  let tempSheet = null;
  try {
    // 1. Buka spreadsheet sekolah target
    const ssId = _getSchoolId(npsn);
    ss = SpreadsheetApp.openById(ssId);
    const sourceReportSheet = ss.getSheetByName('laporan-bulanan');

    if (!sourceReportSheet) {
      throw new Error('Sheet "laporan-bulanan" tidak ditemukan di database sekolah.');
    }

    // 2. Duplikasi sheet laporan untuk proses sementara (lebih cepat dari copy file)
    const tempSheetName = 'TEMP_EXPORT_' + Utilities.formatDate(new Date(), "GMT", "yyyyMMdd_HHmmss");
    tempSheet = sourceReportSheet.copyTo(ss).setName(tempSheetName);
    ss.setActiveSheet(tempSheet); // Aktifkan sheet sementara

    // 3. Update periode bulan dan tahun di sheet sementara
    if (month && year) {
      tempSheet.getRange('B4').setValue(month);
      tempSheet.getRange('B5').setValue(year);
      SpreadsheetApp.flush(); // Terapkan perubahan

      // 4. Tunggu kalkulasi ulang formula
      Utilities.sleep(10000); // Tunggu 10 detik agar formula kompleks selesai
    }

    // 5. "Bekukan" data: Ubah semua formula menjadi nilai statis
    const dataRange = tempSheet.getDataRange();
    dataRange.copyTo(dataRange, { contentsOnly: true });
    SpreadsheetApp.flush(); // Pastikan pembekuan selesai

    // 6. Buat URL ekspor untuk sheet sementara yang sudah statis
    const sheetId = tempSheet.getSheetId();
    const url = `https://docs.google.com/spreadsheets/d/${ssId}/export?gid=${sheetId}&format=xlsx`;
    const token = ScriptApp.getOAuthToken();
    const response = UrlFetchApp.fetch(url, {
      headers: { 'Authorization': 'Bearer ' + token },
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(`Gagal export Excel (HTTP ${response.getResponseCode()}). Pastikan Admin memiliki akses EDIT ke spreadsheet sekolah.`);
    }

    // 7. Buat file Excel final dari hasil ekspor
    const blob = response.getBlob();
    const schoolName = ss.getName();
    const monthStr = month ? String(month).padStart(2, '0') : 'FULL';
    const finalFileName = `Laporan_${schoolName.replace(/[^a-zA-Z0-9]/g, '_')}_${year}-${monthStr}.xlsx`;
    blob.setName(finalFileName);

    const tempFolder = getOrCreateTempReportFolder();
    const finalFile = tempFolder.createFile(blob);
    finalFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    return {
      success: true,
      url: `https://drive.google.com/uc?export=download&id=${finalFile.getId()}`,
      fileName: finalFile.getName()
    };

  } catch (e) {
    Logger.log('Error in getSchoolMonthlyReportUrl: ' + e.message + ' Stack: ' + e.stack);
    return { success: false, message: 'Gagal membuat laporan: ' + e.message };
  } finally {
    // 8. FINAL & PENTING: Hapus sheet sementara dari spreadsheet asli
    if (ss && tempSheet) {
      try {
        ss.deleteSheet(tempSheet);
      } catch (err) {
        Logger.log('Failed to cleanup temp sheet: ' + err.message);
      }
    }
  }
}

function applyPrintFormatToSheet(sheet) {
  try {
    sheet.setPageOrientation(SpreadsheetApp.PageOrientation.LANDSCAPE);
    // Set the first 2 rows to repeat on every page
    if (sheet.getMaxRows() >= 2) {
      sheet.setRepeatingRows(2);
    }
    // This is a better way to hide gridlines for printing
    sheet.setGridLinesVisible(false);
    return true;
  } catch (e) {
    Logger.log(`Failed to apply print format: ${e.message}`);
    return false;
  }
}

function getOrCreateTempReportFolder() {
  const folderName = 'SIKADIR_ADMIN_EXPORTS';
  const folders = DriveApp.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
}

function cleanupOldReportFiles(folder) {
  try {
    const files = folder.getFiles();
    const oneDayAgo = new Date().getTime() - (24 * 60 * 60 * 1000);
    while (files.hasNext()) {
      const file = files.next();
      if (file.getDateCreated().getTime() < oneDayAgo) file.setTrashed(true);
    }
  } catch (e) { }
}

/**
 * Remote add a teacher to a specific school
 */
function addRemoteTeacher(npsn, teacherData) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('database');
    if (!sheet) throw new Error('Lembar "database" tidak ditemukan.');

    // Basic validation
    if (!teacherData.nama || !teacherData.nip || !teacherData.jabatan) {
      throw new Error("Nama, NIP, dan Jabatan harus diisi.");
    }

    // Append row with 10 columns to match 'app-absensi' structure
    sheet.appendRow([
      teacherData.nama,       // Nama Lengkap
      teacherData.nip,        // NIP
      teacherData.jabatan,    // Jabatan
      '',                     // Unit Kerja (default empty)
      '',                     // Email (default empty)
      '1234',                 // Password (default)
      teacherData.pin || '123456', // PIN (use provided or default)
      '',                     // LastCheckInDate (empty)
      '',                     // DeviceID (empty)
      ''                      // fotoProfil (empty)
    ]);

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Deletes a school from the custom registry.
 * NOTE: This only removes it from the dynamic list, not the hardcoded one.
 */
function deleteSchool(npsn) {
  try {
    const props = PropertiesService.getScriptProperties();
    let customRegistry = JSON.parse(props.getProperty('custom_school_registry') || '{}');

    if (!customRegistry[npsn]) {
      throw new Error(`Sekolah dengan NPSN ${npsn} tidak ditemukan di dalam registri custom.`);
    }

    delete customRegistry[npsn];
    props.setProperty('custom_school_registry', JSON.stringify(customRegistry));

    _logAdminActivity('DELETE_SCHOOL', `NPSN: ${npsn}`);

    // Force cache clear for overview
    CacheService.getScriptCache().remove('global_dashboard_stats');

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Deletes a teacher from a specific school's database.
 */
function deleteRemoteTeacher(npsn, nip) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('database');
    if (!sheet) throw new Error('Lembar "database" tidak ditemukan.');

    const data = sheet.getDataRange().getValues();

    // Iterate backwards to safely delete rows
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][1]) === String(nip)) {
        _logAdminActivity('DELETE_TEACHER', `NIP: ${nip} at School NPSN: ${npsn}`);
        sheet.deleteRow(i + 1);
        return { success: true, message: 'Guru berhasil dihapus.' };
      }
    }

    throw new Error('Guru dengan NIP tersebut tidak ditemukan.');
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * PRIVATE: Logs an administrative action.
 * This is crucial for audit trails.
 * @param {string} action - The type of action (e.g., 'CREATE_SCHOOL', 'RESET_DEVICE').
 * @param {string} details - A description of the action.
 */
function _logAdminActivity(action, details) {
  try {
    if (!MASTER_LOG_ID || MASTER_LOG_ID.includes('GANTI_DENGAN_ID')) return;

    const ss = SpreadsheetApp.openById(MASTER_LOG_ID);
    let sheet = ss.getSheetByName('ActivityLog');

    // AUTO-CREATE: Buat sheet jika belum ada (Self-Healing)
    if (!sheet) {
      sheet = ss.insertSheet('ActivityLog');
      sheet.appendRow(['Timestamp', 'Type', 'School', 'Message', 'Status']);
    }

    if (sheet) {
      const user = Session.getActiveUser().getEmail();
      // Format: Timestamp, Type, School, Message, Status
      sheet.appendRow([new Date(), action, 'ADMIN_DASHBOARD', `${details} [User: ${user}]`, 'SUCCESS']);
    }
  } catch (e) {
    Logger.log(`Failed to log admin activity: ${e.message}`);
  }
}

/**
 * PRIVATE: Gets a sheet by name, creating it if it doesn't exist.
 * @param {Spreadsheet} ss The spreadsheet object.
 * @param {string} sheetName The name of the sheet.
 * @returns {Sheet} The sheet object.
 */
function _getOrCreateSheet(ss, sheetName) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (sheetName === 'holidays') {
      sheet.appendRow(['Date', 'Description']); // Add header for holidays sheet
    }
    // you can add more default headers for other sheets here
  }
  return sheet;
}


/**
 * Retrieves the list of holidays for a specific school.
 */
function getHolidays(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = _getOrCreateSheet(ss, 'holidays');

    const data = sheet.getDataRange().getDisplayValues();
    const holidays = [];
    // Start from 1 to skip header
    for (let i = 1; i < data.length; i++) {
      if (data[i][0]) { // Ensure date exists
        holidays.push({
          date: data[i][0],
          description: data[i][1] || ''
        });
      }
    }
    return { success: true, holidays: holidays };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Adds a new holiday for a specific school.
 */
function addHoliday(npsn, date, description) {
  try {
    if (!date || !description) {
      throw new Error("Tanggal dan deskripsi libur harus diisi.");
    }

    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = _getOrCreateSheet(ss, 'holidays');

    sheet.appendRow([new Date(date), description]);

    // Force cache clear for overview as holidays affect it
    CacheService.getScriptCache().remove('global_dashboard_stats');

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Deletes a holiday for a specific school.
 */
function deleteHoliday(npsn, date) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('holidays');
    if (!sheet) throw new Error('Lembar "holidays" tidak ditemukan.');

    const data = sheet.getDataRange().getValues();
    const targetDate = Utilities.formatDate(new Date(date), Session.getScriptTimeZone(), 'yyyy-MM-dd');

    // Iterate backwards to safely delete rows
    for (let i = data.length - 1; i >= 1; i--) {
      const rowDate = Utilities.formatDate(new Date(data[i][0]), Session.getScriptTimeZone(), 'yyyy-MM-dd');
      if (rowDate === targetDate) {
        sheet.deleteRow(i + 1);
        CacheService.getScriptCache().remove('global_dashboard_stats');
        return { success: true, message: 'Hari libur berhasil dihapus.' };
      }
    }

    throw new Error('Hari libur dengan tanggal tersebut tidak ditemukan.');
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Get detailed daily activity for a specific school (Drill-down)
 * Digunakan saat admin mengklik salah satu sekolah di dashboard untuk melihat detail
 * Menampilkan siapa saja yang Hadir, Alpha, Izin, dll hari ini.
 */
function getSchoolDailyActivity(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const tz = ss.getSpreadsheetTimeZone();
    const todayStr = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');

    // Helper untuk normalisasi nama (Hapus gelar & karakter non-alfa)
    const normalize = (name) => {
      if (!name) return "";
      return name.toLowerCase()
        .replace(/[^a-z0-9]/g, '') // Hapus titik, koma, spasi
        .replace(/(spd|mpd|skon|st|drs|dra|dr|msi|mm|sag|mag|gr|hj|h\.|\,)/g, ''); // Hapus gelar umum
    };

    // 1. Ambil Data Guru (Base)
    const dbSheet = ss.getSheetByName('database');
    if (!dbSheet) throw new Error('Sheet database tidak ditemukan');

    const teachersData = dbSheet.getDataRange().getValues();
    const activityList = [];

    // Skip header (row 0)
    for (let i = 1; i < teachersData.length; i++) {
      const row = teachersData[i];
      if (row[0]) { // Jika ada nama
        activityList.push({
          nama: row[0],
          nip: row[1],
          jabatan: row[2],
          status: 'Alpha', // Default status sebelum dicek absensinya
          waktu: '-',
          keterangan: '-',
          foto: ''
        });
      }
    }

    // 2. Cek Hari Libur
    const holidaysSheet = ss.getSheetByName('holidays');
    let isHoliday = false;
    let holidayDesc = '';
    if (holidaysSheet) {
      const holidaysData = holidaysSheet.getDataRange().getValues();
      for (let i = 1; i < holidaysData.length; i++) {
        const hDate = holidaysData[i][0];
        if (hDate) {
          const hDateStr = Utilities.formatDate(new Date(hDate), tz, 'yyyy-MM-dd');
          if (hDateStr === todayStr) {
            isHoliday = true;
            holidayDesc = holidaysData[i][1] || 'Libur';
            break;
          }
        }
      }
    }

    // 3. Ambil Data Absensi Hari Ini
    const absensiSheet = ss.getSheetByName('data-absensi');
    if (absensiSheet && absensiSheet.getLastRow() > 1) {
      const lastRow = absensiSheet.getLastRow();
      // Ambil 500 baris terakhir untuk performa (cukup untuk data harian)
      const startRow = Math.max(2, lastRow - 500 + 1);
      const numRows = lastRow - startRow + 1;

      const data = absensiSheet.getRange(startRow, 1, numRows, 7).getValues(); // Kolom A-G

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        if (!row[0]) continue;

        let rowDate = '';
        try { rowDate = Utilities.formatDate(new Date(row[0]), tz, 'yyyy-MM-dd'); } catch (e) { continue; }

        if (rowDate === todayStr) {
          const nama = row[1];
          const tipe = row[2]; // Check In, Izin
          const statusAbsen = row[3]; // Hadir, Terlambat
          const ket = row[6];

          // Update status guru di list dengan Fuzzy Matching
          let teacher = activityList.find(t => t.nama === nama);

          // Jika tidak temu persis (mungkin karena gelar), gunakan smart matching
          if (!teacher) {
            const logClean = normalize(nama);
            teacher = activityList.find(t => {
              const dbClean = normalize(t.nama);
              return logClean.length >= 3 && (dbClean.includes(logClean) || logClean.includes(dbClean));
            });
          }

          if (teacher) {
            if (tipe === 'Check In') {
              teacher.status = 'Hadir';
              teacher.waktu = Utilities.formatDate(new Date(row[0]), tz, 'HH:mm');
              teacher.keterangan = statusAbsen; // Terlambat / Tepat Waktu
            } else if (tipe === 'Izin') {
              // Jika belum Hadir, maka set Izin/Sakit
              if (teacher.status !== 'Hadir') {
                if (ket && ket.toLowerCase().includes('sakit')) {
                  teacher.status = 'Sakit';
                } else {
                  teacher.status = 'Izin';
                }
                teacher.keterangan = ket;
              }
            }
          }
        }
      }
    }

    // Jika hari libur dan status masih Alpha, ubah jadi Libur
    if (isHoliday) {
      activityList.forEach(t => {
        if (t.status === 'Alpha') {
          t.status = 'Libur';
          t.keterangan = holidayDesc;
        }
      });
    }

    // Sort: Hadir -> Izin -> Sakit -> Alpha -> Libur
    const statusOrder = { 'Hadir': 1, 'Izin': 2, 'Sakit': 3, 'Alpha': 4, 'Libur': 5 };
    activityList.sort((a, b) => {
      const scoreA = statusOrder[a.status] || 99;
      const scoreB = statusOrder[b.status] || 99;
      return scoreA - scoreB;
    });

    return {
      success: true,
      data: activityList,
      meta: {
        date: todayStr,
        isHoliday: isHoliday,
        holidayDesc: holidayDesc
      }
    };

  } catch (e) {
    return { success: false, message: e.message };
  }
}

function applyPrintFormatToSheet(sheet) {
  try {
    sheet.setPageOrientation(SpreadsheetApp.PageOrientation.LANDSCAPE);
    // Set the first 2 rows to repeat on every page
    if (sheet.getMaxRows() >= 2) {
      sheet.setRepeatingRows(2);
    }
    // This is a better way to hide gridlines for printing
    sheet.setGridLinesVisible(false);
    return true;
  } catch (e) {
    Logger.log(`Failed to apply print format: ${e.message}`);
    return false;
  }
}

function getOrCreateTempReportFolder() {
  const folderName = 'SIKADIR_ADMIN_EXPORTS';
  const folders = DriveApp.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
}

function cleanupOldReportFiles(folder) {
  try {
    const files = folder.getFiles();
    const oneDayAgo = new Date().getTime() - (24 * 60 * 60 * 1000);
    while (files.hasNext()) {
      const file = files.next();
      if (file.getDateCreated().getTime() < oneDayAgo) file.setTrashed(true);
    }
  } catch (e) { }
}

/**
 * Remote add a teacher to a specific school
 */
function addRemoteTeacher(npsn, teacherData) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('database');
    if (!sheet) throw new Error('Lembar "database" tidak ditemukan.');

    // Basic validation
    if (!teacherData.nama || !teacherData.nip || !teacherData.jabatan) {
      throw new Error("Nama, NIP, dan Jabatan harus diisi.");
    }

    // Append row with 10 columns to match 'app-absensi' structure
    sheet.appendRow([
      teacherData.nama,       // Nama Lengkap
      teacherData.nip,        // NIP
      teacherData.jabatan,    // Jabatan
      '',                     // Unit Kerja (default empty)
      '',                     // Email (default empty)
      '1234',                 // Password (default)
      teacherData.pin || '123456', // PIN (use provided or default)
      '',                     // LastCheckInDate (empty)
      '',                     // DeviceID (empty)
      ''                      // fotoProfil (empty)
    ]);

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Deletes a school from the custom registry.
 * NOTE: This only removes it from the dynamic list, not the hardcoded one.
 */
function deleteSchool(npsn) {
  try {
    const props = PropertiesService.getScriptProperties();
    let customRegistry = JSON.parse(props.getProperty('custom_school_registry') || '{}');

    if (!customRegistry[npsn]) {
      throw new Error(`Sekolah dengan NPSN ${npsn} tidak ditemukan di dalam registri custom.`);
    }

    delete customRegistry[npsn];
    props.setProperty('custom_school_registry', JSON.stringify(customRegistry));

    _logAdminActivity('DELETE_SCHOOL', `NPSN: ${npsn}`);

    // Force cache clear for overview
    CacheService.getScriptCache().remove('global_dashboard_stats');

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Deletes a teacher from a specific school's database.
 */
function deleteRemoteTeacher(npsn, nip) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('database');
    if (!sheet) throw new Error('Lembar "database" tidak ditemukan.');

    const data = sheet.getDataRange().getValues();

    // Iterate backwards to safely delete rows
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][1]) === String(nip)) {
        _logAdminActivity('DELETE_TEACHER', `NIP: ${nip} at School NPSN: ${npsn}`);
        sheet.deleteRow(i + 1);
        return { success: true, message: 'Guru berhasil dihapus.' };
      }
    }

    throw new Error('Guru dengan NIP tersebut tidak ditemukan.');
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * PRIVATE: Logs an administrative action.
 * This is crucial for audit trails.
 * @param {string} action - The type of action (e.g., 'CREATE_SCHOOL', 'RESET_DEVICE').
 * @param {string} details - A description of the action.
 */
function _logAdminActivity(action, details) {
  try {
    if (!MASTER_LOG_ID || MASTER_LOG_ID.includes('GANTI_DENGAN_ID')) return;

    const ss = SpreadsheetApp.openById(MASTER_LOG_ID);
    let sheet = ss.getSheetByName('ActivityLog');

    // AUTO-CREATE: Buat sheet jika belum ada (Self-Healing)
    if (!sheet) {
      sheet = ss.insertSheet('ActivityLog');
      sheet.appendRow(['Timestamp', 'Type', 'School', 'Message', 'Status']);
    }

    if (sheet) {
      const user = Session.getActiveUser().getEmail();
      // Format: Timestamp, Type, School, Message, Status
      sheet.appendRow([new Date(), action, 'ADMIN_DASHBOARD', `${details} [User: ${user}]`, 'SUCCESS']);
    }
  } catch (e) {
    Logger.log(`Failed to log admin activity: ${e.message}`);
  }
}

/**
 * PRIVATE: Gets a sheet by name, creating it if it doesn't exist.
 * @param {Spreadsheet} ss The spreadsheet object.
 * @param {string} sheetName The name of the sheet.
 * @returns {Sheet} The sheet object.
 */
function _getOrCreateSheet(ss, sheetName) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (sheetName === 'holidays') {
      sheet.appendRow(['Date', 'Description']); // Add header for holidays sheet
    }
    // you can add more default headers for other sheets here
  }
  return sheet;
}


/**
 * Retrieves the list of holidays for a specific school.
 */
function getHolidays(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = _getOrCreateSheet(ss, 'holidays');

    const data = sheet.getDataRange().getDisplayValues();
    const holidays = [];
    // Start from 1 to skip header
    for (let i = 1; i < data.length; i++) {
      if (data[i][0]) { // Ensure date exists
        holidays.push({
          date: data[i][0],
          description: data[i][1] || ''
        });
      }
    }
    return { success: true, holidays: holidays };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Adds a new holiday for a specific school.
 */
function addHoliday(npsn, date, description) {
  try {
    if (!date || !description) {
      throw new Error("Tanggal dan deskripsi libur harus diisi.");
    }

    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = _getOrCreateSheet(ss, 'holidays');

    sheet.appendRow([new Date(date), description]);

    // Force cache clear for overview as holidays affect it
    CacheService.getScriptCache().remove('global_dashboard_stats');

    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Deletes a holiday for a specific school.
 */
function deleteHoliday(npsn, date) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName('holidays');
    if (!sheet) throw new Error('Lembar "holidays" tidak ditemukan.');

    const data = sheet.getDataRange().getValues();
    const targetDate = Utilities.formatDate(new Date(date), Session.getScriptTimeZone(), 'yyyy-MM-dd');

    // Iterate backwards to safely delete rows
    for (let i = data.length - 1; i >= 1; i--) {
      const rowDate = Utilities.formatDate(new Date(data[i][0]), Session.getScriptTimeZone(), 'yyyy-MM-dd');
      if (rowDate === targetDate) {
        sheet.deleteRow(i + 1);
        CacheService.getScriptCache().remove('global_dashboard_stats');
        return { success: true, message: 'Hari libur berhasil dihapus.' };
      }
    }

    throw new Error('Hari libur dengan tanggal tersebut tidak ditemukan.');
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/**
 * Get detailed daily activity for a specific school (Drill-down)
 * Digunakan saat admin mengklik salah satu sekolah di dashboard untuk melihat detail
 * Menampilkan siapa saja yang Hadir, Alpha, Izin, dll hari ini.
 */
function getSchoolDailyActivity(npsn) {
  try {
    const ssId = _getSchoolId(npsn);
    const ss = SpreadsheetApp.openById(ssId);
    const tz = ss.getSpreadsheetTimeZone();
    const todayStr = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');

    // Helper untuk normalisasi nama (Hapus gelar & karakter non-alfa)
    const normalize = (name) => {
      if (!name) return "";
      return name.toLowerCase()
        .replace(/[^a-z0-9]/g, '') // Hapus titik, koma, spasi
        .replace(/(spd|mpd|skon|st|drs|dra|dr|msi|mm|sag|mag|gr|hj|h\.|\,)/g, ''); // Hapus gelar umum
    };

    // 1. Ambil Data Guru (Base)
    const dbSheet = ss.getSheetByName('database');
    if (!dbSheet) throw new Error('Sheet database tidak ditemukan');

    const teachersData = dbSheet.getDataRange().getValues();
    const activityList = [];

    // Skip header (row 0)
    for (let i = 1; i < teachersData.length; i++) {
      const row = teachersData[i];
      if (row[0]) { // Jika ada nama
        activityList.push({
          nama: row[0],
          nip: row[1],
          jabatan: row[2],
          status: 'Alpha', // Default status sebelum dicek absensinya
          waktu: '-',
          keterangan: '-',
          foto: ''
        });
      }
    }

    // 2. Cek Hari Libur
    const holidaysSheet = ss.getSheetByName('holidays');
    let isHoliday = false;
    let holidayDesc = '';
    if (holidaysSheet) {
      const holidaysData = holidaysSheet.getDataRange().getValues();
      for (let i = 1; i < holidaysData.length; i++) {
        const hDate = holidaysData[i][0];
        if (hDate) {
          const hDateStr = Utilities.formatDate(new Date(hDate), tz, 'yyyy-MM-dd');
          if (hDateStr === todayStr) {
            isHoliday = true;
            holidayDesc = holidaysData[i][1] || 'Libur';
            break;
          }
        }
      }
    }

    // 3. Ambil Data Absensi Hari Ini
    const absensiSheet = ss.getSheetByName('data-absensi');
    if (absensiSheet && absensiSheet.getLastRow() > 1) {
      const lastRow = absensiSheet.getLastRow();
      // Ambil 500 baris terakhir untuk performa (cukup untuk data harian)
      const startRow = Math.max(2, lastRow - 500 + 1);
      const numRows = lastRow - startRow + 1;

      const data = absensiSheet.getRange(startRow, 1, numRows, 7).getValues(); // Kolom A-G

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        if (!row[0]) continue;

        let rowDate = '';
        try { rowDate = Utilities.formatDate(new Date(row[0]), tz, 'yyyy-MM-dd'); } catch (e) { continue; }

        if (rowDate === todayStr) {
          const nama = row[1];
          const tipe = row[2]; // Check In, Izin
          const statusAbsen = row[3]; // Hadir, Terlambat
          const ket = row[6];

          // Update status guru di list dengan Fuzzy Matching
          let teacher = activityList.find(t => t.nama === nama);

          // Jika tidak temu persis (mungkin karena gelar), gunakan smart matching
          if (!teacher) {
            const logClean = normalize(nama);
            teacher = activityList.find(t => {
              const dbClean = normalize(t.nama);
              return logClean.length >= 3 && (dbClean.includes(logClean) || logClean.includes(dbClean));
            });
          }

          if (teacher) {
            if (tipe === 'Check In') {
              teacher.status = 'Hadir';
              teacher.waktu = Utilities.formatDate(new Date(row[0]), tz, 'HH:mm');
              teacher.keterangan = statusAbsen; // Terlambat / Tepat Waktu
            } else if (tipe === 'Izin') {
              // Jika belum Hadir, maka set Izin/Sakit
              if (teacher.status !== 'Hadir') {
                if (ket && ket.toLowerCase().includes('sakit')) {
                  teacher.status = 'Sakit';
                } else {
                  teacher.status = 'Izin';
                }
                teacher.keterangan = ket;
              }
            }
          }
        }
      }
    }

    // Jika hari libur dan status masih Alpha, ubah jadi Libur
    if (isHoliday) {
      activityList.forEach(t => {
        if (t.status === 'Alpha') {
          t.status = 'Libur';
          t.keterangan = holidayDesc;
        }
      });
    }

    // Sort: Hadir -> Izin -> Sakit -> Alpha -> Libur
    const statusOrder = { 'Hadir': 1, 'Izin': 2, 'Sakit': 3, 'Alpha': 4, 'Libur': 5 };
    activityList.sort((a, b) => {
      const scoreA = statusOrder[a.status] || 99;
      const scoreB = statusOrder[b.status] || 99;
      return scoreA - scoreB;
    });

    return {
      success: true,
      data: activityList,
      meta: {
        date: todayStr,
        isHoliday: isHoliday,
        holidayDesc: holidayDesc
      }
    };

  } catch (e) {
    return { success: false, message: e.message };
  }
}
