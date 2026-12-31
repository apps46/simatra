/* js/demo-data.js — Adaptor Simulasi Lokal 15 Desa Kecamatan Mataraman (Aktif otomatis hanya bila GAS_URL belum diisi) */
(function () {
  'use strict';

  var DESA_15 = [
    'Baru', 'Bawahan Pasar', 'Bawahan Seberang', 'Bawahan Selan', 'Gunung Ulin',
    'Lok Tamu', 'Mangkalawat', 'Mataraman', 'Pasiraman', 'Pematang Danau',
    'Simpang Tiga', 'Sungai Jati', 'Surian', 'Takuti', 'Tanah Abang'
  ];

  function witaNowStr() {
    var d = new Date(Date.now() + (8 * 3600000));
    return d.toISOString().replace('T', ' ').slice(0, 19);
  }

  function currentPeriode() {
    var d = new Date(Date.now() + (8 * 3600000));
    return d.toISOString().slice(0, 7);
  }

  function buildInitialStore() {
    var per = currentPeriode();
    var yr = per.slice(0, 4);
    var mo = String(Number(per.slice(5, 7)));
    var prevMoNum = Number(mo) === 1 ? 12 : Number(mo) - 1;
    var prevYr = Number(mo) === 1 ? String(Number(yr) - 1) : yr;
    var prevPer = prevYr + '-' + (prevMoNum < 10 ? '0' + prevMoNum : prevMoNum);

    var pop = [];
    var baseSeeds = [1420, 2150, 1680, 1940, 1530, 1390, 1260, 2080, 1490, 1610, 1740, 1350, 1290, 1090, 1460];

    DESA_15.forEach(function (desa, idx) {
      var baseL = Math.round(baseSeeds[idx] * 0.505);
      var baseP = baseSeeds[idx] - baseL;

      /* Data Bulan Lalu (RT 01/01 & RT 02/01) */
      [1, 2].forEach(function (rt) {
        var l0 = Math.round(baseL / 2) + (rt === 1 ? 12 : -12);
        var p0 = Math.round(baseP / 2) + (rt === 1 ? 9 : -9);
        pop.push({
          ID: 'POP-PREV-' + idx + '-' + rt,
          Desa: desa,
          Periode: prevPer,
          Tahun: prevYr,
          Bulan: String(prevMoNum),
          RT_RW: 'RT 0' + rt + '/01',
          Lalu_L: l0 - 2, Lalu_P: p0 - 1, Lalu_Jml: l0 + p0 - 3,
          Lahir_L: 2, Lahir_P: 2, Mati_L: 0, Mati_P: 1,
          Datang_L: 1, Datang_P: 1, Pindah_L: 1, Pindah_P: 1,
          Ini_L: l0, Ini_P: p0, Ini_Jml: l0 + p0,
          Keterangan: 'Rekap rutin',
          Updated_At: witaNowStr(),
          Updated_By: 'admin.' + desa.toLowerCase().replace(/\s+/g, '')
        });

        /* Data Bulan Berjalan */
        var lhL = (idx + rt) % 3 + 1, lhP = (idx % 2) + 1;
        var mtL = idx % 2, mtP = (idx + rt) % 2;
        var dtL = (idx % 3) + 1, dtP = (rt % 2) + 1;
        var pdL = idx % 2, pdP = rt % 2;
        var iniL = l0 + lhL + dtL - mtL - pdL;
        var iniP = p0 + lhP + dtP - mtP - pdP;
        pop.push({
          ID: 'POP-CUR-' + idx + '-' + rt,
          Desa: desa,
          Periode: per,
          Tahun: yr,
          Bulan: mo,
          RT_RW: 'RT 0' + rt + '/01',
          Lalu_L: l0, Lalu_P: p0, Lalu_Jml: l0 + p0,
          Lahir_L: lhL, Lahir_P: lhP, Mati_L: mtL, Mati_P: mtP,
          Datang_L: dtL, Datang_P: dtP, Pindah_L: pdL, Pindah_P: pdP,
          Ini_L: iniL, Ini_P: iniP, Ini_Jml: iniL + iniP,
          Keterangan: 'Periode berjalan',
          Updated_At: witaNowStr(),
          Updated_By: 'admin.' + desa.toLowerCase().replace(/\s+/g, '')
        });
      });
    });

    var aparatur = [
      { ID: 'APR-001', Desa: 'Mataraman', Nama: 'H. Muhammad Rasyid', NIK_NIPD: '6303021205780001', JK: 'L', Tempat_Lahir: 'Martapura', Tgl_Lahir: '1978-05-12', Pendidikan: 'S1', Jabatan: 'Pambakal', No_SK: '188.45/102/KUM/2023', Tgl_SK: '2023-06-15', No_HP: '081251002211', Status: 'Aktif', File_SK_URL: 'https://drive.google.com/file/d/demo-sk-apr1/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'APR-002', Desa: 'Mataraman', Nama: 'Ahmad Fauzi, S.Sos', NIK_NIPD: '6303021809880002', JK: 'L', Tempat_Lahir: 'Mataraman', Tgl_Lahir: '1988-09-18', Pendidikan: 'S1', Jabatan: 'Sekretaris Desa', No_SK: '141/04/SK-MTR/2024', Tgl_SK: '2024-01-10', No_HP: '081349228810', Status: 'Aktif', File_SK_URL: 'https://drive.google.com/file/d/demo-sk-apr2/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'APR-003', Desa: 'Bawahan Selan', Nama: 'Siti Rahmah, A.Md', NIK_NIPD: '6303025403910004', JK: 'P', Tempat_Lahir: 'Bawahan Selan', Tgl_Lahir: '1991-03-14', Pendidikan: 'D3', Jabatan: 'Kaur Keuangan', No_SK: '141/08/SK-BWS/2024', Tgl_SK: '2024-01-12', No_HP: '085248110099', Status: 'Aktif', File_SK_URL: 'https://drive.google.com/file/d/demo-sk-apr3/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanselan' },
      { ID: 'APR-004', Desa: 'Bawahan Pasar', Nama: 'M. Ridwan', NIK_NIPD: '6303020911830001', JK: 'L', Tempat_Lahir: 'Banjar', Tgl_Lahir: '1983-11-09', Pendidikan: 'SMA/Sederajat', Jabatan: 'Kasi Pemerintahan', No_SK: '141/03/SK-BWP/2024', Tgl_SK: '2024-01-08', No_HP: '082153447711', Status: 'Aktif', File_SK_URL: 'https://drive.google.com/file/d/demo-sk-apr4/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanpasar' },
      { ID: 'APR-005', Desa: 'Sungai Jati', Nama: 'Norhasanah, S.AP', NIK_NIPD: '6303024407930003', JK: 'P', Tempat_Lahir: 'Sungai Jati', Tgl_Lahir: '1993-07-04', Pendidikan: 'S1', Jabatan: 'Kaur Perencanaan', No_SK: '141/06/SK-SJT/2024', Tgl_SK: '2024-02-01', No_HP: '081250091188', Status: 'Aktif', File_SK_URL: 'https://drive.google.com/file/d/demo-sk-apr5/view', Updated_At: witaNowStr(), Updated_By: 'admin.sungaijati' }
    ];

    var bpd = [
      { ID: 'BPD-001', Desa: 'Mataraman', Nama: 'Drs. H. Syamsudin', NIK: '6303020102700001', JK: 'L', Tempat_Lahir: 'Mataraman', Tgl_Lahir: '1970-02-01', Pendidikan: 'S1', Jabatan: 'Ketua', No_SK: '188.45/210/KUM/2023', Tgl_SK: '2023-08-10', No_HP: '081251770011', File_SK_URL: 'https://drive.google.com/file/d/demo-bpd1/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'BPD-002', Desa: 'Bawahan Selan', Nama: 'Khairul Anwar', NIK: '6303021904810002', JK: 'L', Tempat_Lahir: 'Banjar', Tgl_Lahir: '1981-04-19', Pendidikan: 'S1', Jabatan: 'Ketua', No_SK: '188.45/214/KUM/2023', Tgl_SK: '2023-08-10', No_HP: '081348992201', File_SK_URL: 'https://drive.google.com/file/d/demo-bpd2/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanselan' }
    ];

    var rtList = [
      { ID: 'RT-001', Desa: 'Mataraman', Nama: 'Abdul Halim', NIK: '6303021103790001', JK: 'L', Tgl_Lahir: '1979-03-11', Pendidikan: 'SMA/Sederajat', Jabatan: 'Ketua RT 01', No_SK: '141/11/KPTS-MTR/2025', Tgl_SK: '2025-01-05', No_HP: '081254331122', File_SK_URL: 'https://drive.google.com/file/d/demo-rt-kol/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'RT-002', Desa: 'Mataraman', Nama: 'Zainal Hakim', NIK: '6303022208820003', JK: 'L', Tgl_Lahir: '1982-08-22', Pendidikan: 'SMA/Sederajat', Jabatan: 'Ketua RT 02', No_SK: '141/11/KPTS-MTR/2025', Tgl_SK: '2025-01-05', No_HP: '081254338899', File_SK_URL: 'https://drive.google.com/file/d/demo-rt-kol/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'RT-003', Desa: 'Bawahan Selan', Nama: 'Supianoor', NIK: '6303020506800004', JK: 'L', Tgl_Lahir: '1980-06-05', Pendidikan: 'SMA/Sederajat', Jabatan: 'Ketua RT 01', No_SK: '141/09/KPTS-BWS/2025', Tgl_SK: '2025-01-07', No_HP: '085249881122', File_SK_URL: 'https://drive.google.com/file/d/demo-rt-bws/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanselan' }
    ];

    var linmas = [
      { ID: 'LMS-001', Desa: 'Mataraman', Nama: 'Rudi Hartono', NIK: '6303021501860002', JK: 'L', Tgl_Lahir: '1986-01-15', Pendidikan: 'SMA/Sederajat', Jabatan: 'Linmas', No_SK: '141/15/KPTS-MTR/2025', Tgl_SK: '2025-01-10', No_HP: '081351223344', File_SK_URL: 'https://drive.google.com/file/d/demo-lms/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'LMS-002', Desa: 'Lok Tamu', Nama: 'Hendra Wijaya', NIK: '6303020709870001', JK: 'L', Tgl_Lahir: '1987-09-07', Pendidikan: 'SMA/Sederajat', Jabatan: 'Linmas', No_SK: '141/12/KPTS-LKT/2025', Tgl_SK: '2025-01-12', No_HP: '082154998877', File_SK_URL: 'https://drive.google.com/file/d/demo-lms2/view', Updated_At: witaNowStr(), Updated_By: 'admin.loktamu' }
    ];

    var karangTaruna = [
      { ID: 'KTR-001', Desa: 'Mataraman', Nama_Karang_Taruna: 'KT Tunas Muda Bakti', Nama: 'Muhammad Rizky, S.Kom', NIK: '6303021406980001', JK: 'L', Tgl_Lahir: '1998-06-14', Pendidikan: 'S1', Jabatan: 'Ketua Umum', No_SK: '14/KPTS-KT/MTR/2026', Tgl_SK: '2026-01-15', No_HP: '081258009911', File_SK_URL: 'https://drive.google.com/file/d/demo-kt-mtr/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'KTR-002', Desa: 'Bawahan Selan', Nama_Karang_Taruna: 'KT Karya Mandiri Selan', Nama: 'Nadia Fitriani', NIK: '6303024910000002', JK: 'P', Tgl_Lahir: '2000-10-09', Pendidikan: 'SMA/Sederajat', Jabatan: 'Sekretaris', No_SK: '18/KPTS-KT/BWS/2026', Tgl_SK: '2026-01-20', No_HP: '085348776655', File_SK_URL: 'https://drive.google.com/file/d/demo-kt-bws/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanselan' },
      { ID: 'KTR-003', Desa: 'Simpang Tiga', Nama_Karang_Taruna: 'KT Harapan Jaya', Nama: 'Fajar Siddiq', NIK: '6303022103970003', JK: 'L', Tgl_Lahir: '1997-03-21', Pendidikan: 'D3', Jabatan: 'Ketua', No_SK: '09/KPTS-KT/SPT/2026', Tgl_SK: '2026-02-02', No_HP: '081347665544', File_SK_URL: 'https://drive.google.com/file/d/demo-kt-spt/view', Updated_At: witaNowStr(), Updated_By: 'admin.simpangtiga' }
    ];

    var pkk = [
      { ID: 'PKK-001', Desa: 'Mataraman', Nama: 'Hj. Mariatul Qibtiyah', NIK: '6303024204820001', JK: 'P', Tgl_Lahir: '1982-04-02', Pendidikan: 'S1', Jabatan: 'Ketua TP-PKK Desa', No_SK: '141/20/KPTS-MTR/2025', Tgl_SK: '2025-01-14', No_HP: '081251887766', File_SK_URL: 'https://drive.google.com/file/d/demo-pkk1/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' }
    ];
    var posyandu = [
      { ID: 'PSY-001', Desa: 'Bawahan Pasar', Nama_Unit: 'Posyandu Melati Indah', Nama: 'Raudatul Jannah', NIK: '6303025008890002', JK: 'P', Tgl_Lahir: '1989-08-10', Pendidikan: 'SMA/Sederajat', Jabatan: 'Kader Utama', No_SK: '141/25/KPTS-BWP/2025', Tgl_SK: '2025-01-18', No_HP: '085245667788', File_SK_URL: 'https://drive.google.com/file/d/demo-psy1/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanpasar' }
    ];
    var bumdes = [
      { ID: 'BMD-001', Desa: 'Gunung Ulin', Nama_Unit: 'BUMDes Berkah Ulin Makmur', Nama: 'H. Darmawan, SE', NIK: '6303021707790003', JK: 'L', Tgl_Lahir: '1979-07-17', Pendidikan: 'S1', Jabatan: 'Direktur BUMDes', No_SK: '140/05/KPTS-GU/2025', Tgl_SK: '2025-01-25', No_HP: '081251443322', File_SK_URL: 'https://drive.google.com/file/d/demo-bmd1/view', Updated_At: witaNowStr(), Updated_By: 'admin.gunungulin' }
    ];
    var gapoktan = [
      { ID: 'GPK-001', Desa: 'Pematang Danau', Nama_Unit: 'Gapoktan Subur Makmur', Nama: 'H. Bahrul Ilmi', NIK: '6303020305740001', JK: 'L', Tgl_Lahir: '1974-05-03', Pendidikan: 'SMA/Sederajat', Jabatan: 'Ketua Gapoktan', No_SK: '141/30/KPTS-PMD/2025', Tgl_SK: '2025-02-01', No_HP: '081349001122', File_SK_URL: 'https://drive.google.com/file/d/demo-gpk1/view', Updated_At: witaNowStr(), Updated_By: 'admin.pematangdanau' }
    ];

    var prodeskel = [
      { ID: 'PRD-001', Desa: 'Mataraman', Tahun: yr, Judul_Informasi: 'Dokumen Pokok & Potensi Desa Mataraman', Keterangan: 'Terverifikasi Semester I', File_PDF_URL: 'https://drive.google.com/file/d/demo-prd1/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'PRD-002', Desa: 'Bawahan Selan', Tahun: yr, Judul_Informasi: 'Profil Sumber Daya Desa Bawahan Selan', Keterangan: 'Lengkap Lampiran', File_PDF_URL: 'https://drive.google.com/file/d/demo-prd2/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanselan' }
    ];
    var evdeskel = [
      { ID: 'EVD-001', Desa: 'Mataraman', Tahun: yr, Judul_Informasi: 'Evaluasi Tingkat Perkembangan Desa (Cepat Berkembang)', Keterangan: 'Nilai Indeks 84,5', File_PDF_URL: 'https://drive.google.com/file/d/demo-evd1/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' }
    ];
    var inovasi = [
      { ID: 'INV-001', Desa: 'Sungai Jati', Tahun: yr, Judul_Informasi: 'Layanan Pengantar Surat Mandiri Terpadu Desa', Keterangan: 'Inovasi Pelayanan Publik', File_PDF_URL: 'https://drive.google.com/file/d/demo-inv1/view', Updated_At: witaNowStr(), Updated_By: 'admin.sungaijati' }
    ];
    var kesenian = [
      { ID: 'KSN-001', Desa: 'Pasiraman', Tahun: yr, Judul_Informasi: 'Grup Maulid Habsyi & Sinoman Hadrah Al-Barokah', Keterangan: 'Seni Budaya Tradisional Banjar', File_PDF_URL: 'https://drive.google.com/file/d/demo-ksn1/view', Updated_At: witaNowStr(), Updated_By: 'admin.pasiraman' }
    ];

    var arsip = [
      { ID: 'ARS-001', Tingkat_Instansi: 'Kecamatan', Desa: 'Kecamatan Mataraman', Jenis_Surat: 'SK Kec', Nomor_Surat: '188.45/012/KEC-MTR/' + yr, Tanggal_Surat: yr + '-02-14', Tentang_Perihal: 'Penetapan Tim Verifikasi Evaluasi Perkembangan Desa (Evdeskel)', File_PDF_URL: 'https://drive.google.com/file/d/demo-ars1/view', Updated_At: witaNowStr(), Updated_By: 'admin.kecamatan' },
      { ID: 'ARS-002', Tingkat_Instansi: 'Desa', Desa: 'Bawahan Pasar', Jenis_Surat: 'Perdes', Nomor_Surat: '140/04/PERDES-BP/' + yr, Tanggal_Surat: yr + '-02-10', Tentang_Perihal: 'Anggaran Pendapatan dan Belanja Desa (APBDes) Tahun Anggaran ' + yr, File_PDF_URL: 'https://drive.google.com/file/d/demo-ars2/view', Updated_At: witaNowStr(), Updated_By: 'admin.bawahanpasar' },
      { ID: 'ARS-003', Tingkat_Instansi: 'Desa', Desa: 'Mataraman', Jenis_Surat: 'SK Desa', Nomor_Surat: '141/19/SK-MTR/' + yr, Tanggal_Surat: yr + '-02-05', Tentang_Perihal: 'Pembentukan Kelompok Sadar Wisata & Pelestarian Budaya Banjar', File_PDF_URL: 'https://drive.google.com/file/d/demo-ars3/view', Updated_At: witaNowStr(), Updated_By: 'admin.mataraman' },
      { ID: 'ARS-004', Tingkat_Instansi: 'Desa', Desa: 'Gunung Ulin', Jenis_Surat: 'Perdes', Nomor_Surat: '140/02/PERDES-GU/' + yr, Tanggal_Surat: yr + '-01-28', Tentang_Perihal: 'Pengelolaan Badan Usaha Milik Desa (BUMDes) Sektor Agribisnis', File_PDF_URL: 'https://drive.google.com/file/d/demo-ars4/view', Updated_At: witaNowStr(), Updated_By: 'admin.gunungulin' }
    ];

    var operatorNames = [
      'Rahmat Hidayat', 'M. Ridwan', 'Laila Sari', 'Siti Rahmah', 'Darmawan',
      'Hendra Wijaya', 'Aulia Rahman', 'Ahmad Fauzi', 'Maulana Yusuf', 'Bahrul Ilmi',
      'Fajar Siddiq', 'Norhasanah', 'M.ahrus', 'Syarifuddin', 'Nurul Huda'
    ];
    var lastMods = ['Kependudukan', 'Save_Arsip', 'Aparatur', 'Karang_Taruna', 'Bumdes', 'Linmas', 'Kependudukan', 'Karang_Taruna', 'Kesenian_Budaya', 'Gapoktan', 'Karang_Taruna', 'Inovasi_Desa', 'Prodeskel', 'Kependudukan', 'PKK'];

    var users = [{
      ID: 'USR-KEC',
      Username: 'admin.kecamatan',
      Role: 'Kecamatan',
      Desa: 'Kecamatan',
      Nama_Lengkap: 'Admin Utama Kecamatan Mataraman',
      Status_Akun: 'Aktif',
      Last_Login: witaNowStr(),
      Last_Active: witaNowStr(),
      Last_Module: 'Dashboard',
      Online: true
    }];

    DESA_15.forEach(function (d, i) {
      var online = (i % 3 !== 2);
      users.push({
        ID: 'USR-D' + (i + 1),
        Username: 'admin.' + d.toLowerCase().replace(/\s+/g, ''),
        Role: 'Desa',
        Desa: d,
        Nama_Lengkap: operatorNames[i],
        Status_Akun: 'Aktif',
        Last_Login: witaNowStr(),
        Last_Active: witaNowStr(),
        Last_Module: lastMods[i],
        Online: online
      });
    });

    var logs = [
      { ID: 'LOG-1', Timestamp: witaNowStr(), Username: 'admin.mataraman', Role: 'Desa', Desa: 'Mataraman', Modul: 'Kependudukan', Aksi: 'UPDATE', Target_ID: 'POP-CUR-7-1', Ringkasan: 'Memperbarui mutasi RT 01/01 Desa Mataraman' },
      { ID: 'LOG-2', Timestamp: witaNowStr(), Username: 'admin.bawahanselan', Role: 'Desa', Desa: 'Bawahan Selan', Modul: 'Karang_Taruna', Aksi: 'CREATE', Target_ID: 'KTR-002', Ringkasan: 'Menambah pengurus KT Karya Mandiri Selan' },
      { ID: 'LOG-3', Timestamp: witaNowStr(), Username: 'admin.sungaijati', Role: 'Desa', Desa: 'Sungai Jati', Modul: 'Inovasi_Desa', Aksi: 'UPLOAD', Target_ID: 'INV-001', Ringkasan: 'Mengunggah dokumen PDF Inovasi Pelayanan' },
      { ID: 'LOG-4', Timestamp: witaNowStr(), Username: 'admin.bawahanpasar', Role: 'Desa', Desa: 'Bawahan Pasar', Modul: 'Save_Arsip', Aksi: 'CREATE', Target_ID: 'ARS-002', Ringkasan: 'Mengarsipkan Perdes APBDes Bawahan Pasar' },
      { ID: 'LOG-5', Timestamp: witaNowStr(), Username: 'admin.loktamu', Role: 'Desa', Desa: 'Lok Tamu', Modul: 'Linmas', Aksi: 'UPDATE', Target_ID: 'LMS-002', Ringkasan: 'Memperbarui SK Kolektif Satlinmas Lok Tamu' }
    ];

    return {
      tables: {
        Kependudukan: pop,
        Aparatur: aparatur,
        Kelembagaan_BPD: bpd,
        Rukun_Tetangga: rtList,
        Linmas: linmas,
        PKK: pkk,
        Posyandu: posyandu,
        Bumdes: bumdes,
        Karang_Taruna: karangTaruna,
        Gapoktan: gapoktan,
        Prodeskel: prodeskel,
        Evdeskel: evdeskel,
        Inovasi_Desa: inovasi,
        Kesenian_Budaya: kesenian,
        Save_Arsip: arsip
      },
      users: users,
      logs48h: logs
    };
  }

  function loadStore() {
    try {
      var raw = sessionStorage.getItem('simatra_demo_store_v2');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var init = buildInitialStore();
    saveStore(init);
    return init;
  }

  function saveStore(st) {
    try { sessionStorage.setItem('simatra_demo_store_v2', JSON.stringify(st)); } catch (e) {}
  }

  function filterByUser(rows, user, modul) {
    if (!user || user.role === 'Kecamatan') return rows.slice();
    return rows.filter(function (r) {
      if (modul === 'Save_Arsip') return r.Desa === user.desa && r.Jenis_Surat !== 'SK Kec';
      return r.Desa === user.desa;
    });
  }

  /* Handler Simulasi Kontrak REST API Turbo2 */
  window.SIMATRA_DEMO = {
    DESA_LIST: DESA_15,
    handle: function (req) {
      var st = loadStore();
      var act = req.action;
      var p = req.payload || {};
      var sesudah = p._sesudah;
      if (sesudah) delete p._sesudah;

      var curUser = null;
      if (req.token && req.token.indexOf('demo.') === 0) {
        try { curUser = JSON.parse(atob(req.token.slice(5))); } catch (e) {}
      }

      function execSingle(a, pay, usr) {
        if (a === 'public.landing') {
          var pop = st.tables.Kependudukan || [];
          var lat = {};
          pop.forEach(function (r) {
            var k = r.Desa + '|' + r.RT_RW;
            if (!lat[k] || r.Periode >= lat[k].Periode) lat[k] = r;
          });
          var peta = {};
          DESA_15.forEach(function (d) { peta[d] = { desa: d, l: 0, p: 0, total: 0, rtTerlapor: 0, aparatur: 0, lkd: 0, arsip: 0 }; });
          var tl = 0, tp = 0;
          Object.keys(lat).forEach(function (k) {
            var r = lat[k], l = +r.Ini_L || 0, p2 = +r.Ini_P || 0;
            tl += l; tp += p2;
            if (peta[r.Desa]) { peta[r.Desa].l += l; peta[r.Desa].p += p2; peta[r.Desa].total += l + p2; peta[r.Desa].rtTerlapor++; }
          });
          return {
            ok: true,
            data: {
              totalPenduduk: tl + tp, totalL: tl, totalP: tp, jumlahDesa: 15,
              totalRtTerlapor: Object.keys(lat).length,
              totalAparatur: (st.tables.Aparatur || []).length,
              totalBpd: (st.tables.Kelembagaan_BPD || []).length,
              totalLkd: 642, totalArsip: (st.tables.Save_Arsip || []).length, totalDokumen: 12,
              mutasi: { periode: currentPeriode(), lahirL: 28, lahirP: 24, matiL: 5, matiP: 4, datangL: 19, datangP: 17, pindahL: 11, pindahP: 9 },
              perDesa: DESA_15.map(function (d) { return peta[d]; })
            }
          };
        }

        if (a === 'auth.login') {
          var un = String(pay.username || '').trim().toLowerCase();
          var pw = String(pay.password || '');
          if (!un || !pw) return { ok: false, error: { code: 'VALIDATION', message: 'Username dan kata sandi wajib diisi.' } };
          var found = null;
          for (var i = 0; i < st.users.length; i++) {
            if (st.users[i].Username.toLowerCase() === un) { found = st.users[i]; break; }
          }
          if (!found && un === 'darurat') {
            found = { ID: 'USR-EM', Username: 'darurat', Role: 'Kecamatan', Desa: 'Kecamatan', Nama_Lengkap: 'Super Admin Darurat', Status_Akun: 'Aktif' };
          }
          if (!found) return { ok: false, error: { code: 'AUTH_FAILED', message: 'Akun tidak ditemukan. Gunakan tombol Pratinjau Instan atau username admin.kecamatan / admin.<namadesa>.' } };
          if (found.Status_Akun !== 'Aktif') return { ok: false, error: { code: 'FORBIDDEN', message: 'Akun desa ini sedang dinonaktifkan.' } };
          var me = { id: found.ID, username: found.Username, role: found.Role, desa: found.Desa, nama: found.Nama_Lengkap };
          var tok = 'demo.' + btoa(JSON.stringify(me));
          return { ok: true, data: { token: tok, me: me } };
        }

        if (!usr) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk kembali.' } };

        if (a === 'auth.boot') {
          return {
            ok: true,
            data: {
              me: usr,
              appName: 'SI-MATRA',
              orgName: 'Pemerintah Kecamatan Mataraman, Kabupaten Banjar',
              version: '2.0.0-demo',
              tz: 'WITA',
              maxPdfBytes: 10485760,
              desaList: usr.role === 'Kecamatan' ? DESA_15 : [usr.desa],
              allDesaList: DESA_15
            }
          };
        }

        if (a === 'modul.bundle') {
          var tbl = {};
          Object.keys(st.tables).forEach(function (m) {
            tbl[m] = filterByUser(st.tables[m], usr, m);
          });
          var out = { tables: tbl, serverTimeWita: witaNowStr() };
          if (usr.role === 'Kecamatan') {
            out.users = st.users;
            out.logs48h = st.logs48h;
          }
          return { ok: true, data: out };
        }

        if (a === 'modul.save') {
          var m = pay.modul;
          var rec = Object.assign({}, pay.record || {});
          if (usr.role === 'Desa') rec.Desa = usr.desa;
          if (m === 'Kependudukan') {
            var pr = String(rec.Periode || currentPeriode());
            rec.Tahun = pr.slice(0, 4);
            rec.Bulan = String(Number(pr.slice(5, 7)));
            ['Lalu_L', 'Lalu_P', 'Lahir_L', 'Lahir_P', 'Mati_L', 'Mati_P', 'Datang_L', 'Datang_P', 'Pindah_L', 'Pindah_P'].forEach(function (k) {
              rec[k] = Math.max(0, Math.floor(Number(rec[k] || 0)));
            });
            rec.Lalu_Jml = rec.Lalu_L + rec.Lalu_P;
            rec.Ini_L = rec.Lalu_L + rec.Lahir_L + rec.Datang_L - rec.Mati_L - rec.Pindah_L;
            rec.Ini_P = rec.Lalu_P + rec.Lahir_P + rec.Datang_P - rec.Mati_P - rec.Pindah_P;
            if (rec.Ini_L < 0 || rec.Ini_P < 0) return { ok: false, error: { code: 'VALIDATION', message: 'Penduduk Bulan Ini tidak boleh bernilai negatif.' } };
            rec.Ini_Jml = rec.Ini_L + rec.Ini_P;
          }
          if (m === 'Linmas') rec.Jabatan = 'Linmas';
          var lkdSet = ['Rukun_Tetangga', 'Linmas', 'PKK', 'Posyandu', 'Bumdes', 'Karang_Taruna', 'Gapoktan'];
          if (lkdSet.indexOf(m) > -1) {
            var sameDesa = (st.tables[m] || []).filter(function (x) { return x.Desa === rec.Desa; });
            for (var s = sameDesa.length - 1; s >= 0; s--) {
              if (!rec.File_SK_URL && sameDesa[s].File_SK_URL) {
                rec.File_SK_URL = sameDesa[s].File_SK_URL;
                rec.No_SK = rec.No_SK || sameDesa[s].No_SK;
                rec.Tgl_SK = rec.Tgl_SK || sameDesa[s].Tgl_SK;
                break;
              }
            }
            if (m === 'Karang_Taruna' && !String(rec.Nama_Karang_Taruna || '').trim()) {
              if (sameDesa.length && sameDesa[sameDesa.length - 1].Nama_Karang_Taruna) {
                rec.Nama_Karang_Taruna = sameDesa[sameDesa.length - 1].Nama_Karang_Taruna;
              } else {
                return { ok: false, error: { code: 'VALIDATION', message: 'Nama Karang Taruna wajib diisi.' } };
              }
            }
          }
          rec.Updated_At = witaNowStr();
          rec.Updated_By = usr.username;
          var list = st.tables[m] || [];
          if (rec.ID) {
            for (var u = 0; u < list.length; u++) {
              if (list[u].ID === rec.ID) { list[u] = Object.assign({}, list[u], rec); rec = list[u]; break; }
            }
          } else {
            rec.ID = m.slice(0, 3).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
            list.push(rec);
          }
          st.tables[m] = list;
          st.logs48h.unshift({ ID: 'LOG-' + Date.now(), Timestamp: witaNowStr(), Username: usr.username, Role: usr.role, Desa: rec.Desa || usr.desa, Modul: m, Aksi: 'SAVE', Target_ID: rec.ID, Ringkasan: 'Menyimpan data ' + m });
          saveStore(st);
          return { ok: true, data: { modul: m, record: rec } };
        }

        if (a === 'modul.copyPrevMonth') {
          var tp = pay.periode;
          var th = Number(tp.slice(0, 4)), bl = Number(tp.slice(5, 7));
          var pTh = bl === 1 ? th - 1 : th, pBl = bl === 1 ? 12 : bl - 1;
          var pp = pTh + '-' + (pBl < 10 ? '0' + pBl : pBl);
          var df = usr.role === 'Desa' ? usr.desa : (pay.desa || 'ALL');
          var src = st.tables.Kependudukan.filter(function (r) {
            return r.Periode === pp && (df === 'ALL' || !df || r.Desa === df);
          });
          if (!src.length) return { ok: false, error: { code: 'NOT_FOUND', message: 'Data bulan lalu (' + pp + ') tidak ditemukan.' } };
          var exist = {};
          st.tables.Kependudukan.forEach(function (r) { if (r.Periode === tp) exist[r.Desa + '|' + r.RT_RW] = 1; });
          var n = 0;
          src.forEach(function (s) {
            if (exist[s.Desa + '|' + s.RT_RW]) return;
            n++;
            st.tables.Kependudukan.push({
              ID: 'POP-' + Date.now().toString(36).toUpperCase() + '-' + n,
              Desa: s.Desa, Periode: tp, Tahun: String(th), Bulan: String(bl), RT_RW: s.RT_RW,
              Lalu_L: s.Ini_L, Lalu_P: s.Ini_P, Lalu_Jml: s.Ini_Jml,
              Lahir_L: 0, Lahir_P: 0, Mati_L: 0, Mati_P: 0, Datang_L: 0, Datang_P: 0, Pindah_L: 0, Pindah_P: 0,
              Ini_L: s.Ini_L, Ini_P: s.Ini_P, Ini_Jml: s.Ini_Jml,
              Keterangan: 'Saldo dari ' + pp, Updated_At: witaNowStr(), Updated_By: usr.username
            });
          });
          saveStore(st);
          return { ok: true, data: { copied: n, prevPeriode: pp, targetPeriode: tp } };
        }

        if (a === 'modul.delete') {
          var md = pay.modul;
          st.tables[md] = (st.tables[md] || []).filter(function (r) { return r.ID !== pay.id; });
          saveStore(st);
          return { ok: true, data: { deletedId: pay.id, modul: md } };
        }

        if (a === 'upload.chunk') {
          if (Number(pay.totalBytes || 0) > 10485760) {
            return { ok: false, error: { code: 'FILE_TOO_LARGE', message: 'Ukuran PDF melebihi 10 MB.' } };
          }
          var done = Number(pay.chunkIndex) >= Number(pay.totalChunks) - 1;
          return {
            ok: true,
            data: done
              ? { done: true, fileId: 'demo-' + Date.now(), fileName: pay.fileName, url: 'https://drive.google.com/file/d/demo-pdf-' + Date.now() + '/view' }
              : { done: false, received: Number(pay.chunkIndex) + 1, totalChunks: Number(pay.totalChunks) }
          };
        }

        if (a === 'users.toggle') {
          var target = null;
          st.users.forEach(function (u) {
            if (u.ID === pay.id) { u.Status_Akun = u.Status_Akun === 'Aktif' ? 'Non-Aktif' : 'Aktif'; target = u; }
          });
          saveStore(st);
          return { ok: true, data: { id: pay.id, status: target ? target.Status_Akun : 'Aktif' } };
        }

        if (a === 'users.resetPass') {
          var uFound = st.users.filter(function (u) { return u.ID === pay.id; })[0];
          return { ok: true, data: { id: pay.id, username: uFound ? uFound.Username : 'user', desa: uFound ? uFound.Desa : '', tempPassword: 'Mataraman' + Math.floor(1000 + Math.random() * 9000) } };
        }

        if (a === 'users.save') {
          var newId = 'USR-' + Date.now().toString(36).toUpperCase();
          var tmpP = pay.Password || ('Desa' + Math.floor(1000 + Math.random() * 9000));
          st.users.push({ ID: newId, Username: String(pay.Username).toLowerCase(), Role: pay.Role || 'Desa', Desa: pay.Desa, Nama_Lengkap: pay.Nama_Lengkap, Status_Akun: 'Aktif', Last_Login: '-', Last_Active: '-', Last_Module: '-', Online: false });
          saveStore(st);
          return { ok: true, data: { id: newId, username: pay.Username, tempPassword: tmpP } };
        }

        if (a === 'auth.changePass') {
          return { ok: true, data: { changed: true } };
        }

        if (a === 'migrasi.preview' || a === 'migrasi.execute') {
          var details = Object.keys(st.tables).map(function (k, idx) {
            return { sheet: k, ditemukan: true, sourceCount: st.tables[k].length, inserted: a === 'migrasi.preview' ? (idx % 3) : (idx % 3), updated: idx % 2, skipped: st.tables[k].length };
          });
          return { ok: true, data: { dryRun: a === 'migrasi.preview', sourceTitle: 'Spreadsheet Lama SI-MATRA (Simulasi)', totalInserted: 14, totalUpdated: 7, totalSkipped: 38, details: details } };
        }

        return { ok: true, data: {} };
      }

      var res = execSingle(act, p, curUser);
      if (res.ok && Array.isArray(sesudah) && sesudah.length) {
        var nextUser = curUser;
        if (act === 'auth.login' && res.data && res.data.me) nextUser = res.data.me;
        res.sesudah = sesudah.map(function (item) {
          return execSingle(item[0], item[1] || {}, nextUser);
        });
      }
      res.ms = 12;
      res.v = '2.0.0-demo';
      return Promise.resolve(res);
    }
  };
})();
