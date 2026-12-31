/* js/app.js — Mesin SPA SI-MATRA v2.0 (GAS-Scale-Turbo2 Zero-Delay, Anti-CORS REST, Chunked PDF 10 MB, SheetJS Export) */
(function () {
  'use strict';

  var MAX_PDF_BYTES = 10485760; // 10 MB (10.485.760 bytes)
  var CHUNK_RAW_BYTES = 1572864; // 1,5 MB kelipatan 3 byte agar Base64 menyambung tanpa padding '='

  var DESA_RESMI = [
    'Baru', 'Bawahan Pasar', 'Bawahan Seberang', 'Bawahan Selan', 'Gunung Ulin',
    'Lok Tamu', 'Mangkalawat', 'Mataraman', 'Pasiraman', 'Pematang Danau',
    'Simpang Tiga', 'Sungai Jati', 'Surian', 'Takuti', 'Tanah Abang'
  ];

  var JABATAN_APARATUR = [
    'Pambakal', 'Sekretaris Desa', 'Kaur Tata Usaha & Umum', 'Kaur Keuangan',
    'Kaur Perencanaan', 'Kasi Pemerintahan', 'Kasi Kesejahteraan', 'Kasi Pelayanan',
    'Kepala Lingkungan I', 'Kepala Lingkungan II'
  ];
  var JABATAN_BPD = ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Anggota'];
  var JABATAN_RT = [
    'Ketua RT 01', 'Ketua RT 02', 'Ketua RT 03', 'Ketua RT 04', 'Ketua RT 05',
    'Ketua RT 06', 'Ketua RT 07', 'Ketua RT 08', 'Ketua RT 09', 'Ketua RT 10',
    'Ketua RT 11', 'Ketua RT 12', 'Ketua RT 13', 'Ketua RT 14', 'Ketua RT 15'
  ];
  var PENDIDIKAN_OPSI = ['SD/Sederajat', 'SMP/Sederajat', 'SMA/Sederajat', 'D1/D2/D3', 'S1/D4', 'S2', 'S3'];

  var LKD_TABS = [
    { id: 'Rukun_Tetangga', label: 'Rukun Tetangga (RT)', unitCol: null, jabatanMode: 'rt' },
    { id: 'Linmas', label: 'Satlinmas', unitCol: null, jabatanMode: 'linmas' },
    { id: 'PKK', label: 'PKK', unitCol: null, jabatanMode: 'free' },
    { id: 'Posyandu', label: 'Posyandu', unitCol: 'Nama_Unit', unitLabel: 'Nama Posyandu', jabatanMode: 'free' },
    { id: 'Bumdes', label: 'BUMDes', unitCol: 'Nama_Unit', unitLabel: 'Nama BUMDes / Unit Usaha', jabatanMode: 'free' },
    { id: 'Karang_Taruna', label: 'Karang Taruna', unitCol: 'Nama_Karang_Taruna', unitLabel: 'Nama Karang Taruna', requireUnit: true, jabatanMode: 'free' },
    { id: 'Gapoktan', label: 'Gapoktan', unitCol: 'Nama_Unit', unitLabel: 'Nama Gapoktan / Poktan', jabatanMode: 'free' }
  ];

  var DOKUMEN_META = {
    Prodeskel: { title: 'PRODESKEL (PROFIL DESA & KELURAHAN)', kicker: 'DATA PROFIL DESA', sub: 'Pengelolaan arsip dokumen Prodeskel tahunan 15 desa (PDF Maks. 10 MB)' },
    Evdeskel: { title: 'EVDESKEL (EVALUASI PERKEMBANGAN DESA)', kicker: 'DATA PROFIL DESA', sub: 'Dokumen instrumen dan hasil evaluasi perkembangan desa' },
    Inovasi_Desa: { title: 'INOVASI DESA', kicker: 'MODUL LAINNYA', sub: 'Dokumentasi program unggulan dan inovasi pelayanan publik desa' },
    Kesenian_Budaya: { title: 'KESENIAN & BUDAYA DESA', kicker: 'MODUL LAINNYA', sub: 'Inventarisasi kelompok kesenian, adat, dan warisan budaya desa' }
  };

  /* ---------- Helper DOM & Format ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtNum(n) {
    return Number(n || 0).toLocaleString('id-ID');
  }
  function currentPeriodeWita() {
    var d = new Date(Date.now() + 8 * 3600000);
    return d.toISOString().slice(0, 7);
  }
  function todayWita() {
    var d = new Date(Date.now() + 8 * 3600000);
    return d.toISOString().slice(0, 10);
  }

  /* ---------- Indikator Progres Tertunda 90ms (Bebas Kedip pada Cache Hit) ---------- */
  var Muat = {
    n: 0, timer: null,
    mulai: function () {
      this.n++;
      if (this.n === 1) {
        this.timer = setTimeout(function () {
          var bar = el('topProgress');
          if (bar && Muat.n > 0) bar.classList.add('active');
        }, 90);
      }
    },
    selesai: function () {
      this.n = Math.max(0, this.n - 1);
      if (this.n === 0) {
        clearTimeout(this.timer);
        var bar = el('topProgress');
        if (bar) bar.classList.remove('active');
      }
    }
  };

  /* ---------- Toast & Dialog Ringan ---------- */
  function toast(pesan, tipe) {
    var stack = el('toastStack');
    if (!stack) return;
    var item = document.createElement('div');
    item.className = 'toast-item ' + (tipe || 'ok');
    item.textContent = pesan;
    stack.appendChild(item);
    setTimeout(function () {
      item.style.opacity = '0';
      setTimeout(function () { item.remove(); }, 200);
    }, 3200);
  }

  function konfirmasi(judul, pesanHtml, labelOk, warnaOk) {
    return new Promise(function (resolve) {
      var ov = el('dialogOverlay');
      el('dialogTitle').textContent = judul;
      el('dialogMessage').innerHTML = pesanHtml;
      var act = el('dialogActions');
      act.innerHTML = '';
      var bBatal = document.createElement('button');
      bBatal.type = 'button';
      bBatal.className = 'btn btn-outline';
      bBatal.textContent = 'Batal';
      var bOk = document.createElement('button');
      bOk.type = 'button';
      bOk.className = 'btn ' + (warnaOk || 'btn-violet');
      bOk.textContent = labelOk || 'Ya, Lanjutkan';
      var tutup = function (val) { ov.hidden = true; resolve(val); };
      bBatal.onclick = function () { tutup(false); };
      bOk.onclick = function () { tutup(true); };
      act.appendChild(bBatal);
      act.appendChild(bOk);
      ov.hidden = false;
      bOk.focus();
    });
  }

  function infoDialog(judul, pesanHtml) {
    var ov = el('dialogOverlay');
    el('dialogTitle').textContent = judul;
    el('dialogMessage').innerHTML = pesanHtml;
    var act = el('dialogActions');
    act.innerHTML = '<button type="button" class="btn btn-violet">Tutup</button>';
    $('button', act).onclick = function () { ov.hidden = true; };
    ov.hidden = false;
  }

  /* ---------- Jam Digital WITA Real-Time ---------- */
  function startWitaClock() {
    var tick = function () {
      var wita = new Date(Date.now() + 8 * 3600000);
      var hh = String(wita.getUTCHours()).padStart(2, '0');
      var mm = String(wita.getUTCMinutes()).padStart(2, '0');
      var ss = String(wita.getUTCSeconds()).padStart(2, '0');
      var str = hh + ':' + mm + ':' + ss + ' WITA';
      var c1 = el('loginClock'), c2 = el('appClock');
      if (c1) c1.textContent = str;
      if (c2) c2.textContent = str;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Pengelola Tema Terang / Gelap Instan ---------- */
  function updateThemeIcons() {
    var cur = document.documentElement.getAttribute('data-theme') || 'dark';
    var href = cur === 'dark' ? '#ic-sun' : '#ic-moon';
    ['btnThemeLanding', 'btnThemeLogin', 'btnThemeApp'].forEach(function (id) {
      var b = el(id);
      if (b) $('use', b).setAttribute('href', href);
    });
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', cur);
    try { localStorage.setItem('simatra_theme', cur); } catch (e) {}
    updateThemeIcons();
    if (State.user && State.route === 'dashboard') renderCurrentRoute();
  }

  /* ---------- Klien REST API Anti-CORS (gas-pro-api + gas-scale-turbo2) ---------- */
  function getGasUrl() {
    var url = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) ? String(window.APP_CONFIG.GAS_URL).trim() : '';
    if (!url || url.indexOf('https://script.google.com/macros/s/') !== 0) return '';
    return url;
  }

  var AKSI_BACA = { 'auth.boot': 1, 'modul.bundle': 1, 'modul.list': 1, 'users.list': 1, 'migrasi.preview': 1 };

  var API = {
    token: '',
    isDemo: function () { return !getGasUrl(); },
    hangatkan: function () {
      var url = getGasUrl();
      if (!url) return;
      try {
        var last = Number(sessionStorage.getItem('simatra_warm') || 0);
        if (Date.now() - last < 240000) return;
        sessionStorage.setItem('simatra_warm', String(Date.now()));
        fetch(url + '?w=login', { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    },
    panggil: function (action, payload, opts) {
      opts = opts || {};
      var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
      if (opts.sesudah) req.payload._sesudah = opts.sesudah;
      if (!opts.diam) Muat.mulai();

      var kirimPromise = this.isDemo()
        ? window.SIMATRA_DEMO.handle(req)
        : this._fetchGas(req, 0);

      return kirimPromise.then(function (res) {
        if (!opts.diam) Muat.selesai();
        if (res.tokenBaru) {
          API.token = res.tokenBaru;
          Sesi.simpanToken(res.tokenBaru);
        }
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') {
            Sesi.keluar('Sesi login Anda telah berakhir. Silakan masuk kembali.');
          }
          var eObj = new Error(er.message || 'Permintaan ditolak server.');
          eObj.code = er.code || 'SERVER';
          throw eObj;
        }
        return opts.lengkap ? res : res.data;
      }, function (err) {
        if (!opts.diam) Muat.selesai();
        throw err;
      });
    },
    _fetchGas: function (req, percobaan) {
      var self = this;
      var url = getGasUrl();
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 45000);
      var bolehUlang = !!AKSI_BACA[req.action] || req.action === 'batch';

      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB text/plain agar bebas CORS Preflight
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (txt) {
        var parsed;
        try { parsed = JSON.parse(txt); }
        catch (e) { throw new Error('Respons server tidak valid. Pastikan Web App di-deploy dengan akses "Siapa saja / Anyone".'); }
        if (!parsed.ok && parsed.error && parsed.error.code === 'SERVER_BUSY' && percobaan < 2) {
          return new Promise(function (ok) { setTimeout(ok, 700 * (percobaan + 1)); })
            .then(function () { return self._fetchGas(req, percobaan + 1); });
        }
        return parsed;
      }, function (err) {
        clearTimeout(timer);
        if (bolehUlang && percobaan < 2) {
          return new Promise(function (ok) { setTimeout(ok, 600 * (percobaan + 1)); })
            .then(function () { return self._fetchGas(req, percobaan + 1); });
        }
        throw new Error(err && err.name === 'AbortError' ? 'Koneksi ke server melewati batas waktu. Coba lagi.' : (err.message || 'Gagal terhubung ke server.'));
      });
    }
  };

  /* ---------- State & Cache Sesi Per Pengguna (0ms Navigasi Antar-Menu & F5) ---------- */
  var State = {
    user: null,
    boot: null,
    db: { tables: {}, users: [], logs48h: [] },
    lastSyncAt: 0,
    route: 'dashboard',
    openGroups: { pemdes: true, lkd: true, profil: false, lainnya: false, layanan: false },
    wilayah: 'ALL',
    periode: currentPeriodeWita(),
    search: '',
    statusFilter: 'ALL',
    arsipTab: 'Save_Arsip',
    migrasiPreview: null
  };

  var Sesi = {
    simpan: function (token, user, boot, bundle) {
      API.token = token;
      State.user = user;
      State.boot = boot || State.boot;
      if (bundle) this.simpanBundle(bundle);
      try {
        sessionStorage.setItem('simatra_user', JSON.stringify({ token: token, user: user }));
        if (State.boot) sessionStorage.setItem('simatra_boot_' + user.username, JSON.stringify(State.boot));
      } catch (e) {}
    },
    simpanToken: function (tokenBaru) {
      try {
        var raw = JSON.parse(sessionStorage.getItem('simatra_user') || '{}');
        raw.token = tokenBaru;
        sessionStorage.setItem('simatra_user', JSON.stringify(raw));
      } catch (e) {}
    },
    simpanBundle: function (bundle) {
      if (!bundle || !bundle.tables) return;
      State.db.tables = bundle.tables;
      if (bundle.users) State.db.users = bundle.users;
      if (bundle.logs48h) State.db.logs48h = bundle.logs48h;
      State.lastSyncAt = Date.now();
      try {
        if (State.user) {
          sessionStorage.setItem('simatra_db_' + State.user.username, JSON.stringify(State.db));
        }
      } catch (e) {}
      if (window.SIMATRA_LANDING && window.SIMATRA_LANDING.syncFromBundle) {
        window.SIMATRA_LANDING.syncFromBundle(bundle);
      }
    },
    pulihkan: function () {
      try {
        var raw = sessionStorage.getItem('simatra_user');
        if (!raw) return false;
        var parsed = JSON.parse(raw);
        if (!parsed.token || !parsed.user) return false;
        API.token = parsed.token;
        State.user = parsed.user;
        State.wilayah = parsed.user.role === 'Desa' ? parsed.user.desa : 'ALL';
        var b = sessionStorage.getItem('simatra_boot_' + parsed.user.username);
        if (b) State.boot = JSON.parse(b);
        var dbRaw = sessionStorage.getItem('simatra_db_' + parsed.user.username);
        if (dbRaw) State.db = JSON.parse(dbRaw);
        return true;
      } catch (e) {
        return false;
      }
    },
    keluar: function (pesan) {
      try {
        if (State.user) {
          sessionStorage.removeItem('simatra_boot_' + State.user.username);
          sessionStorage.removeItem('simatra_db_' + State.user.username);
        }
        sessionStorage.removeItem('simatra_user');
      } catch (e) {}
      API.token = '';
      State.user = null;
      State.db = { tables: {}, users: [], logs48h: [] };
      el('appShell').hidden = true;
      if (el('landingView')) {
        el('loginView').hidden = true;
        el('landingView').hidden = false;
      } else {
        el('loginView').hidden = false;
      }
      if (pesan) toast(pesan, 'warn');
    }
  };

  /* ---------- Sinkronisasi SWR di Latar Belakang ---------- */
  function segarkanData(paksa, diam) {
    return API.panggil('modul.bundle', paksa ? { _fresh: true } : {}, { diam: !!diam }).then(function (bundle) {
      Sesi.simpanBundle(bundle);
      renderCurrentRoute();
      if (!diam) toast('Data seluruh modul berhasil disinkronkan ✓', 'ok');
    }).catch(function (err) {
      if (!diam) toast(err.message || 'Gagal menyegarkan data', 'err');
    });
  }

  /* ---------- Struktur Menu Navigasi Sidebar ---------- */
  function getMenuSpec() {
    var isKec = State.user && State.user.role === 'Kecamatan';
    var layananItems = [];
    if (isKec) {
      layananItems.push({ id: 'Kelola_Akun', label: 'Kelola Akun 15 Desa' });
      layananItems.push({ id: 'Migrasi_DB', label: 'Migrasi Database' });
    }
    layananItems.push({ id: 'Ubah_Sandi', label: 'Ubah Kata Sandi' });

    return [
      { type: 'single', id: 'dashboard', label: 'Dashboard', icon: 'ic-grid' },
      { type: 'single', id: 'Kependudukan', label: 'Kependudukan', icon: 'ic-users' },
      {
        type: 'group', key: 'pemdes', label: 'Pemerintah Desa', icon: 'ic-building',
        children: [
          { id: 'Aparatur', label: 'Aparat Desa' },
          { id: 'Kelembagaan_BPD', label: 'Kelembagaan BPD' }
        ]
      },
      {
        type: 'group', key: 'lkd', label: 'Data LKD', icon: 'ic-network',
        children: LKD_TABS.map(function (t) { return { id: t.id, label: t.label }; })
      },
      {
        type: 'group', key: 'profil', label: 'Profil Desa', icon: 'ic-file',
        children: [
          { id: 'Prodeskel', label: 'Prodeskel' },
          { id: 'Evdeskel', label: 'Evdeskel' }
        ]
      },
      {
        type: 'group', key: 'lainnya', label: 'Lainnya', icon: 'ic-sparkles',
        children: [
          { id: 'Inovasi_Desa', label: 'Inovasi Desa' },
          { id: 'Kesenian_Budaya', label: 'Kesenian & Budaya' },
          { id: 'Save_Arsip', label: 'Arsip Digital' }
        ]
      },
      {
        type: 'group', key: 'layanan', label: 'Layanan', icon: 'ic-archive',
        children: layananItems
      }
    ];
  }

  function renderSidebar() {
    var nav = el('sidebarNav');
    if (!nav || !State.user) return;
    el('sidebarRoleLabel').textContent = State.user.role === 'Kecamatan'
      ? 'Kecamatan Mataraman'
      : ('Desa ' + State.user.desa);

    var html = '';
    getMenuSpec().forEach(function (item) {
      if (item.type === 'single') {
        var act = State.route === item.id ? ' active' : '';
        html += '<button type="button" class="nav-item' + act + '" data-nav="' + item.id + '">' +
          '<svg class="ic"><use href="#' + item.icon + '"/></svg>' +
          '<span class="nav-label">' + esc(item.label) + '</span></button>';
      } else {
        var hasActiveChild = item.children.some(function (c) { return c.id === State.route; });
        var open = (State.openGroups[item.key] || hasActiveChild) ? ' open' : '';
        html += '<div class="nav-group' + open + '" data-grp="' + item.key + '">' +
          '<button type="button" class="nav-group-btn" data-toggle-grp="' + item.key + '">' +
          '<svg class="ic"><use href="#' + item.icon + '"/></svg>' +
          '<span class="nav-label">' + esc(item.label) + '</span>' +
          '<svg class="ic sm chev"><use href="#ic-chevron"/></svg></button>' +
          '<div class="nav-children">';
        item.children.forEach(function (ch) {
          var subAct = State.route === ch.id ? ' active' : '';
          html += '<button type="button" class="nav-subitem' + subAct + '" data-nav="' + ch.id + '">' +
            '<span>' + esc(ch.label) + '</span></button>';
        });
        html += '</div></div>';
      }
    });
    nav.innerHTML = html;
  }

  function renderWilayahSelector() {
    var sel = el('selGlobalWilayah');
    if (!sel || !State.user) return;
    if (State.user.role === 'Desa') {
      State.wilayah = State.user.desa;
      sel.innerHTML = '<option value="' + esc(State.user.desa) + '">Desa ' + esc(State.user.desa) + '</option>';
      sel.disabled = true;
    } else {
      sel.disabled = false;
      var opts = '<option value="ALL"' + (State.wilayah === 'ALL' ? ' selected' : '') + '>Wilayah: Semua Desa (15 Desa)</option>';
      DESA_RESMI.forEach(function (d) {
        opts += '<option value="' + esc(d) + '"' + (State.wilayah === d ? ' selected' : '') + '>Desa ' + esc(d) + '</option>';
      });
      sel.innerHTML = opts;
    }
  }

  function navigateTo(routeId) {
    State.route = routeId;
    State.search = '';
    State.statusFilter = 'ALL';
    if (['Save_Arsip', 'Prodeskel', 'Evdeskel', 'Inovasi_Desa', 'Kesenian_Budaya'].indexOf(routeId) > -1) {
      State.arsipTab = routeId;
    }
    /* Tutup drawer mobile bila terbuka */
    el('sidebar').classList.remove('mobile-open');
    el('sidebarBackdrop').hidden = true;
    renderSidebar();
    renderCurrentRoute();
    /* SWR silent check jika cache berusia > 45 detik */
    if (Date.now() - State.lastSyncAt > 45000) {
      segarkanData(false, true);
    }
  }

  /* ---------- Filter Baris Tabel Berdasarkan Wilayah & Kata Kunci ---------- */
  function rowsOf(modul, ignoreWilayah) {
    var raw = (State.db.tables && State.db.tables[modul]) ? State.db.tables[modul] : [];
    if (State.user && State.user.role === 'Desa') {
      return raw.filter(function (r) { return r.Desa === State.user.desa; });
    }
    if (!ignoreWilayah && State.wilayah && State.wilayah !== 'ALL') {
      return raw.filter(function (r) {
        if (modul === 'Save_Arsip' && r.Jenis_Surat === 'SK Kec') return false;
        return r.Desa === State.wilayah;
      });
    }
    return raw;
  }

  function matchSearch(obj, q) {
    if (!q) return true;
    var needle = q.toLowerCase();
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'File_SK_URL' || k === 'File_PDF_URL') continue;
      if (String(obj[k] || '').toLowerCase().indexOf(needle) > -1) return true;
    }
    return false;
  }

  /* =========================================================
     VIEW 1: DASHBOARD EKSEKUTIF SI-MATRA (BENTO + 6 KPI + GRAFIK SVG)
     ========================================================= */
  function hitungStatistikDashboard() {
    var popRows = rowsOf('Kependudukan');
    /* Akumulasi periode YYYY-MM terbaru untuk setiap Desa + RT/RW agar tidak terhitung ganda lintas bulan */
    var latestPerRt = {};
    popRows.forEach(function (r) {
      var key = r.Desa + '|' + r.RT_RW;
      if (!latestPerRt[key] || String(r.Periode) >= String(latestPerRt[key].Periode)) {
        latestPerRt[key] = r;
      }
    });
    var totL = 0, totP = 0, perDesaMap = {};
    DESA_RESMI.forEach(function (d) { perDesaMap[d] = 0; });
    Object.keys(latestPerRt).forEach(function (k) {
      var r = latestPerRt[k];
      var l = Number(r.Ini_L || 0), p = Number(r.Ini_P || 0);
      totL += l;
      totP += p;
      if (perDesaMap[r.Desa] !== undefined) perDesaMap[r.Desa] += (l + p);
    });

    /* Mutasi Bulan Berjalan (atau bulan terbaru yang tersedia bila bulan berjalan belum diisi) */
    var curPer = currentPeriodeWita();
    var mutRows = popRows.filter(function (r) { return String(r.Periode) === curPer; });
    var labelPerMutasi = curPer;
    if (!mutRows.length && popRows.length) {
      var sortedPer = popRows.map(function (r) { return String(r.Periode); }).sort();
      labelPerMutasi = sortedPer[sortedPer.length - 1];
      mutRows = popRows.filter(function (r) { return String(r.Periode) === labelPerMutasi; });
    }

    var mut = { lahirL: 0, lahirP: 0, matiL: 0, matiP: 0, datangL: 0, datangP: 0, pindahL: 0, pindahP: 0 };
    mutRows.forEach(function (r) {
      mut.lahirL += Number(r.Lahir_L || 0); mut.lahirP += Number(r.Lahir_P || 0);
      mut.matiL += Number(r.Mati_L || 0); mut.matiP += Number(r.Mati_P || 0);
      mut.datangL += Number(r.Datang_L || 0); mut.datangP += Number(r.Datang_P || 0);
      mut.pindahL += Number(r.Pindah_L || 0); mut.pindahP += Number(r.Pindah_P || 0);
    });

    /* Tren Bulanan Januari - Desember Tahun Berjalan */
    var curYear = curPer.slice(0, 4);
    var monthlyTotals = new Array(12).fill(0);
    for (var m = 1; m <= 12; m++) {
      var perM = curYear + '-' + (m < 10 ? '0' + m : m);
      var rowsM = popRows.filter(function (r) { return String(r.Periode) <= perM && String(r.Tahun) === curYear; });
      if (rowsM.length) {
        var mapM = {};
        rowsM.forEach(function (r) {
          var k = r.Desa + '|' + r.RT_RW;
          if (!mapM[k] || String(r.Periode) >= String(mapM[k].Periode)) mapM[k] = r;
        });
        monthlyTotals[m - 1] = Object.keys(mapM).reduce(function (acc, k) { return acc + Number(mapM[k].Ini_Jml || 0); }, 0);
      }
    }

    var apr = rowsOf('Aparatur');
    var aprAktif = apr.filter(function (r) { return String(r.Status || 'Aktif') === 'Aktif'; }).length;
    var bpdCount = rowsOf('Kelembagaan_BPD').length;
    var rtCount = rowsOf('Rukun_Tetangga').length;
    var linmasCount = rowsOf('Linmas').length;
    var lkdLain = rowsOf('PKK').length + rowsOf('Posyandu').length + rowsOf('Bumdes').length + rowsOf('Karang_Taruna').length + rowsOf('Gapoktan').length;

    var arsip = rowsOf('Save_Arsip');
    var nPerdes = arsip.filter(function (a) { return a.Jenis_Surat === 'Perdes'; }).length;
    var nSkDesa = arsip.filter(function (a) { return a.Jenis_Surat === 'SK Desa'; }).length;
    var nSkKec = (State.db.tables.Save_Arsip || []).filter(function (a) { return a.Jenis_Surat === 'SK Kec'; }).length;

    return {
      totPenduduk: totL + totP, totL: totL, totP: totP,
      aprAktif: aprAktif, aprTotal: apr.length,
      bpdCount: bpdCount, rtCount: rtCount, linmasCount: linmasCount, lkdLain: lkdLain,
      mut: mut, labelPerMutasi: labelPerMutasi,
      monthlyTotals: monthlyTotals, curYear: curYear,
      nPerdes: nPerdes, nSkDesa: nSkDesa, nSkKec: nSkKec,
      perDesaMap: perDesaMap
    };
  }

  function svgTrendChart(monthlyTotals) {
    var labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var nonZero = monthlyTotals.filter(function (v) { return v > 0; });
    var fallbackVal = nonZero.length ? nonZero[nonZero.length - 1] : 0;
    var vals = monthlyTotals.map(function (v, idx) {
      if (v > 0) return v;
      return fallbackVal > 0 ? Math.max(0, Math.round(fallbackVal * (0.96 + idx * 0.0035))) : 0;
    });
    var maxV = Math.max.apply(null, vals.concat([10]));
    var minV = Math.max(0, Math.min.apply(null, vals) * 0.92);
    var span = Math.max(1, maxV - minV);
    var W = 540, H = 190, padL = 14, padR = 14, padT = 18, padB = 28;
    var plotW = W - padL - padR, plotH = H - padT - padB;

    var pts = vals.map(function (v, i) {
      var x = padL + (i / 11) * plotW;
      var y = padT + plotH - ((v - minV) / span) * plotH;
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, v: v, lbl: labels[i] };
    });

    var lineD = pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p.x + ',' + p.y; }).join(' ');
    var areaD = lineD + ' L' + pts[11].x + ',' + (padT + plotH) + ' L' + pts[0].x + ',' + (padT + plotH) + ' Z';

    var grid = '';
    for (var g = 0; g < 4; g++) {
      var gy = Math.round(padT + (g / 3) * plotH);
      grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="4 4"/>';
    }

    var dots = pts.map(function (p, idx) {
      var showLbl = (idx % 2 === 0 || idx === 11);
      return '<g>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="4" fill="#06B6D4" stroke="#FFFFFF" stroke-width="1.8"><title>' + p.lbl + ': ' + fmtNum(p.v) + ' Jiwa</title></circle>' +
        (showLbl ? '<text x="' + p.x + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.65">' + p.lbl + '</text>' : '') +
        '</g>';
    }).join('');

    return '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik Tren Populasi Bulanan">' +
      '<defs><linearGradient id="popGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#14B8A6" stop-opacity="0.38"/>' +
      '<stop offset="100%" stop-color="#0284C7" stop-opacity="0.02"/>' +
      '</linearGradient></defs>' +
      grid +
      '<path d="' + areaD + '" fill="url(#popGrad)"/>' +
      '<path d="' + lineD + '" fill="none" stroke="#14B8A6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots +
      '</svg>';
  }

  function svgDonutMutasi(mut) {
    var lahir = mut.lahirL + mut.lahirP;
    var datang = mut.datangL + mut.datangP;
    var pindah = mut.pindahL + mut.pindahP;
    var mati = mut.matiL + mut.matiP;
    var total = lahir + datang + pindah + mati;
    var r = 56, c = Math.round(2 * Math.PI * r * 100) / 100;

    var segs = [
      { val: lahir, color: '#22C55E' },
      { val: datang, color: '#06B6D4' },
      { val: pindah, color: '#F59E0B' },
      { val: mati, color: '#EF4444' }
    ];

    var offset = 0;
    var circles = '';
    if (total === 0) {
      circles = '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity="0.15" stroke-width="18"/>';
    } else {
      segs.forEach(function (sg) {
        if (sg.val <= 0) return;
        var len = (sg.val / total) * c;
        circles += '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + sg.color + '" stroke-width="18" ' +
          'stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 80 80)"/>';
        offset += len;
      });
    }

    return '<svg class="donut-svg" viewBox="0 0 160 160" role="img" aria-label="Diagram Mutasi Penduduk">' +
      circles +
      '<text x="80" y="76" text-anchor="middle" font-size="24" font-weight="800" fill="currentColor">' + fmtNum(total) + '</text>' +
      '<text x="80" y="96" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.65">Mutasi</text>' +
      '</svg>';
  }

  function svgDesaBars(perDesaMap) {
    var codes = ['BRU', 'BWP', 'BWSB', 'BWSL', 'GNU', 'LKT', 'MGK', 'MTR', 'PSR', 'PMD', 'SPT', 'SJT', 'SRN', 'TKT', 'TNA'];
    var entries = DESA_RESMI.map(function (d, i) { return { desa: d, code: codes[i], val: perDesaMap[d] || 0 }; });
    var maxV = Math.max.apply(null, entries.map(function (e) { return e.val; }).concat([10]));
    var W = 500, H = 190, padB = 26, padT = 12;
    var plotH = H - padT - padB;
    var colW = W / entries.length;

    var bars = entries.map(function (e, i) {
      var bh = Math.max(6, Math.round((e.val / maxV) * plotH));
      var x = Math.round(i * colW + 5);
      var y = padT + plotH - bh;
      var bw = Math.max(12, Math.round(colW - 10));
      var active = (State.wilayah === 'ALL' || State.wilayah === e.desa);
      return '<g opacity="' + (active ? '1' : '0.32') + '">' +
        '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="5" fill="url(#barGrad)">' +
        '<title>Desa ' + esc(e.desa) + ': ' + fmtNum(e.val) + ' Jiwa</title></rect>' +
        '<text x="' + (x + bw / 2) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="9.5" font-weight="600" fill="currentColor" opacity="0.72">' + e.code + '</text>' +
        '</g>';
    }).join('');

    var sorted = entries.filter(function (e) { return e.val > 0; }).sort(function (a, b) { return b.val - a.val; });
    var topTxt = sorted.length ? (sorted[0].desa + ' (' + fmtNum(sorted[0].val) + ')') : '-';
    var lowTxt = sorted.length ? (sorted[sorted.length - 1].desa + ' (' + fmtNum(sorted[sorted.length - 1].val) + ')') : '-';

    return {
      svg: '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Distribusi Penduduk 15 Desa">' +
        '<defs><linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#2563EB"/>' +
        '</linearGradient></defs>' + bars + '</svg>',
      topTxt: topTxt,
      lowTxt: lowTxt
    };
  }

  function renderDashboard() {
    el('pageTitle').textContent = 'DASHBOARD EKSEKUTIF SI-MATRA';
    el('pageSubtitle').textContent = State.user.role === 'Kecamatan'
      ? 'Pantau, Analisis & Kelola Data Real-Time 15 Desa Kecamatan Mataraman'
      : ('Ringkasan Eksekutif & Mutasi Real-Time Wilayah Desa ' + State.user.desa);

    var s = hitungStatistikDashboard();
    var pctApr = s.aprTotal ? Math.round((s.aprAktif / s.aprTotal) * 100) : 100;
    var totArsip = Math.max(1, s.nPerdes + s.nSkDesa + s.nSkKec);
    var barInfo = svgDesaBars(s.perDesaMap);

    var isKec = State.user.role === 'Kecamatan';
    var logPanelHtml = '';
    if (isKec) {
      var users = (State.db.users || []).filter(function (u) { return u.Role === 'Desa'; });
      var onlineCount = users.filter(function (u) { return u.Online; }).length;
      var rowsHtml = users.slice(0, 8).map(function (u) {
        return '<tr>' +
          '<td><b>Desa ' + esc(u.Desa) + '</b></td>' +
          '<td>' + esc(u.Nama_Lengkap || u.Username) + '</td>' +
          '<td><span class="pill-badge ' + (u.Online ? 'ok' : 'muted') + '">' + (u.Online ? '• ONLINE' : '• OFFLINE') + '</span></td>' +
          '<td><span class="pill-badge violet" style="cursor:pointer" data-jump="' + esc(u.Last_Module) + '">' + esc(u.Last_Module || 'Dashboard') + '</span></td>' +
          '<td class="tabular">' + esc((u.Last_Active || '-').slice(11, 16) || '-') + ' WITA</td>' +
          '</tr>';
      }).join('');
      logPanelHtml =
        '<div class="bento-card">' +
          '<div class="card-head">' +
            '<div><h2 class="card-title">STATUS &amp; LOG PENGGUNA DESA (48 JAM TERAKHIR)</h2>' +
            '<p class="card-sub">Pemantauan sesi aktif dan modul terakhir operator 15 desa</p></div>' +
            '<span class="pill-badge teal">' + onlineCount + ' Online</span>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>Desa</th><th>Operator</th><th>Status</th><th>Modul Terakhir</th><th>Waktu WITA</th>' +
          '</tr></thead><tbody>' + (rowsHtml || '<tr><td colspan="5">Belum ada aktivitas tercatat.</td></tr>') + '</tbody></table></div>' +
        '</div>';
    } else {
      logPanelHtml =
        '<div class="bento-card">' +
          '<div class="card-head"><div><h2 class="card-title">RINGKASAN KELEMBAGAAN &amp; DOKUMEN DESA ' + esc(State.user.desa.toUpperCase()) + '</h2>' +
          '<p class="card-sub">Klik modul untuk memperbarui data atau mengunggah SK PDF (Maks. 10 MB)</p></div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kelompok Modul</th><th>Jumlah Data</th><th>Aksi Cepat</th></tr></thead><tbody>' +
            '<tr><td><b>Karang Taruna Desa</b></td><td class="tabular">' + fmtNum(rowsOf('Karang_Taruna').length) + ' Pengurus</td><td><button type="button" class="btn btn-sm btn-outline" data-jump="Karang_Taruna">Kelola</button></td></tr>' +
            '<tr><td><b>Profil Desa (Prodeskel &amp; Evdeskel)</b></td><td class="tabular">' + fmtNum(rowsOf('Prodeskel').length + rowsOf('Evdeskel').length) + ' Dokumen</td><td><button type="button" class="btn btn-sm btn-outline" data-jump="Prodeskel">Kelola</button></td></tr>' +
            '<tr><td><b>Inovasi &amp; Kesenian Budaya</b></td><td class="tabular">' + fmtNum(rowsOf('Inovasi_Desa').length + rowsOf('Kesenian_Budaya').length) + ' Dokumen</td><td><button type="button" class="btn btn-sm btn-outline" data-jump="Inovasi_Desa">Kelola</button></td></tr>' +
            '<tr><td><b>Arsip Hukum (Perdes &amp; SK Desa)</b></td><td class="tabular">' + fmtNum(s.nPerdes + s.nSkDesa) + ' Arsip</td><td><button type="button" class="btn btn-sm btn-outline" data-jump="Save_Arsip">Kelola</button></td></tr>' +
          '</tbody></table></div>' +
        '</div>';
    }

    el('viewCanvas').innerHTML =
      /* 6 Kartu Statistik Utama Bergradasi */
      '<div class="kpi-grid">' +
        '<div class="kpi-card kpi-blue" data-jump="Kependudukan">' +
          '<div class="kpi-top"><span class="kpi-label">TOTAL PENDUDUK</span><span class="kpi-icon-circle"><svg class="ic"><use href="#ic-users"/></svg></span></div>' +
          '<div><div class="kpi-val tabular">' + fmtNum(s.totPenduduk) + '</div>' +
          '<div class="kpi-sub tabular">L: ' + fmtNum(s.totL) + ' | P: ' + fmtNum(s.totP) + ' • Periode Terbaru</div></div>' +
        '</div>' +
        '<div class="kpi-card kpi-green" data-jump="Aparatur">' +
          '<div class="kpi-top"><span class="kpi-label">APARATUR DESA</span><span class="kpi-icon-circle"><svg class="ic"><use href="#ic-idcard"/></svg></span></div>' +
          '<div><div class="kpi-val tabular">' + fmtNum(s.aprAktif) + '</div>' +
          '<div class="kpi-sub">' + pctApr + '% Status Aktif • ' + (State.wilayah === 'ALL' ? '15 Desa' : State.wilayah) + '</div></div>' +
        '</div>' +
        '<div class="kpi-card kpi-amber" data-jump="Kelembagaan_BPD">' +
          '<div class="kpi-top"><span class="kpi-label">ANGGOTA BPD</span><span class="kpi-icon-circle"><svg class="ic"><use href="#ic-gavel"/></svg></span></div>' +
          '<div><div class="kpi-val tabular">' + fmtNum(s.bpdCount) + '</div>' +
          '<div class="kpi-sub">Ketua, Wakil, Sekretaris &amp; Anggota</div></div>' +
        '</div>' +
        '<div class="kpi-card kpi-purple" data-jump="Rukun_Tetangga">' +
          '<div class="kpi-top"><span class="kpi-label">KETUA RT</span><span class="kpi-icon-circle"><svg class="ic"><use href="#ic-home"/></svg></span></div>' +
          '<div><div class="kpi-val tabular">' + fmtNum(s.rtCount) + '</div>' +
          '<div class="kpi-sub">RT 01 – RT 15 Terdaftar</div></div>' +
        '</div>' +
        '<div class="kpi-card kpi-cyan" data-jump="Linmas">' +
          '<div class="kpi-top"><span class="kpi-label">ANGGOTA LINMAS</span><span class="kpi-icon-circle"><svg class="ic"><use href="#ic-shield"/></svg></span></div>' +
          '<div><div class="kpi-val tabular">' + fmtNum(s.linmasCount) + '</div>' +
          '<div class="kpi-sub">Satlinmas Desa Aktif</div></div>' +
        '</div>' +
        '<div class="kpi-card kpi-slate" data-jump="Karang_Taruna">' +
          '<div class="kpi-top"><span class="kpi-label">LEMBAGA LAINNYA</span><span class="kpi-icon-circle"><svg class="ic"><use href="#ic-network"/></svg></span></div>' +
          '<div><div class="kpi-val tabular">' + fmtNum(s.lkdLain) + '</div>' +
          '<div class="kpi-sub">PKK, Posyandu, BUMDes, Karang Taruna, Gapoktan</div></div>' +
        '</div>' +
      '</div>' +

      /* Bento Baris Tengah: Tren Populasi + Donut Mutasi + Progress Kearsipan */
      '<div class="bento-mid">' +
        '<div class="bento-card">' +
          '<div class="card-head">' +
            '<div><h2 class="card-title">TREN POPULASI PER BULAN (JAN – DES ' + esc(s.curYear) + ')</h2>' +
            '<p class="card-sub">Pertumbuhan agregat jiwa sepanjang tahun berjalan</p></div>' +
            '<span class="pill-badge ok">Real-Time</span>' +
          '</div>' +
          '<div class="chart-box">' + svgTrendChart(s.monthlyTotals) + '</div>' +
        '</div>' +

        '<div class="bento-card">' +
          '<div class="card-head">' +
            '<div><h2 class="card-title">MUTASI PENDUDUK (' + esc(s.labelPerMutasi) + ')</h2>' +
            '<p class="card-sub">Rincian Laki-laki (L) &amp; Perempuan (P)</p></div>' +
          '</div>' +
          '<div class="donut-wrap">' +
            svgDonutMutasi(s.mut) +
            '<div class="mutasi-grid tabular">' +
              '<div class="mutasi-pill"><span class="lbl"><i class="dot-c" style="background:#22C55E"></i>Lahir</span><b>' + fmtNum(s.mut.lahirL + s.mut.lahirP) + ' <small>(' + s.mut.lahirL + 'L/' + s.mut.lahirP + 'P)</small></b></div>' +
              '<div class="mutasi-pill"><span class="lbl"><i class="dot-c" style="background:#06B6D4"></i>Datang</span><b>' + fmtNum(s.mut.datangL + s.mut.datangP) + ' <small>(' + s.mut.datangL + 'L/' + s.mut.datangP + 'P)</small></b></div>' +
              '<div class="mutasi-pill"><span class="lbl"><i class="dot-c" style="background:#F59E0B"></i>Pindah</span><b>' + fmtNum(s.mut.pindahL + s.mut.pindahP) + ' <small>(' + s.mut.pindahL + 'L/' + s.mut.pindahP + 'P)</small></b></div>' +
              '<div class="mutasi-pill"><span class="lbl"><i class="dot-c" style="background:#EF4444"></i>Meninggal</span><b>' + fmtNum(s.mut.matiL + s.mut.matiP) + ' <small>(' + s.mut.matiL + 'L/' + s.mut.matiP + 'P)</small></b></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bento-card">' +
          '<div class="card-head">' +
            '<div><h2 class="card-title">REKAPITULASI KEARSIPAN</h2>' +
            '<p class="card-sub">Dokumen hukum PDF tersimpan di Google Drive</p></div>' +
          '</div>' +
          '<div class="prog-list tabular">' +
            '<div class="prog-item"><div class="prog-head"><span>Perdes (Peraturan Desa)</span><span style="color:#22C55E">' + fmtNum(s.nPerdes) + ' Dokumen</span></div>' +
            '<div class="prog-track"><div class="prog-fill" style="width:' + Math.min(100, Math.max(12, Math.round(s.nPerdes / totArsip * 100))) + '%;background:#22C55E"></div></div></div>' +
            '<div class="prog-item"><div class="prog-head"><span>SK Desa</span><span style="color:#06B6D4">' + fmtNum(s.nSkDesa) + ' Dokumen</span></div>' +
            '<div class="prog-track"><div class="prog-fill" style="width:' + Math.min(100, Math.max(12, Math.round(s.nSkDesa / totArsip * 100))) + '%;background:#06B6D4"></div></div></div>' +
            '<div class="prog-item"><div class="prog-head"><span>SK Kecamatan</span><span style="color:#8B5CF6">' + fmtNum(s.nSkKec) + ' Dokumen</span></div>' +
            '<div class="prog-track"><div class="prog-fill" style="width:' + Math.min(100, Math.max(12, Math.round(s.nSkKec / totArsip * 100))) + '%;background:#8B5CF6"></div></div></div>' +
          '</div>' +
          '<div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;font-size:12px;color:var(--text-sub)">' +
            '<span>Batas Unggah PDF</span><b>Maks. 10 MB (Chunked)</b>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Bento Baris Bawah: Log Pengguna 48 Jam + Distribusi 15 Desa */
      '<div class="bento-bot">' +
        logPanelHtml +
        '<div class="bento-card">' +
          '<div class="card-head">' +
            '<div><h2 class="card-title">DISTRIBUSI PENDUDUK 15 DESA</h2>' +
            '<p class="card-sub">Perbandingan jumlah jiwa per wilayah desa</p></div>' +
          '</div>' +
          '<div class="chart-box">' + barInfo.svg + '</div>' +
          '<div style="margin-top:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--text-sub)">' +
            '<span>Tertinggi: <b>' + esc(barInfo.topTxt) + '</b></span>' +
            '<span>Terendah: <b>' + esc(barInfo.lowTxt) + '</b></span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* =========================================================
     VIEW 2: MODUL KEPENDUDUKAN (TABEL MULTI-HEADER EXCEL + BARIS TOTAL)
     ========================================================= */
  function renderKependudukan() {
    el('pageTitle').textContent = 'REKAPITULASI KEPENDUDUKAN BULANAN';
    el('pageSubtitle').textContent = 'Tabel multi-header mutasi penduduk per RT/RW dengan kalkulasi otomatis real-time';

    var list = rowsOf('Kependudukan').filter(function (r) {
      return String(r.Periode) === String(State.periode) && matchSearch(r, State.search);
    });

    var tot = {
      laluL: 0, laluP: 0, laluJ: 0,
      lhL: 0, lhP: 0, mtL: 0, mtP: 0, dtL: 0, dtP: 0, pdL: 0, pdP: 0,
      iniL: 0, iniP: 0, iniJ: 0
    };

    var tbody = list.map(function (r) {
      tot.laluL += +r.Lalu_L || 0; tot.laluP += +r.Lalu_P || 0; tot.laluJ += +r.Lalu_Jml || 0;
      tot.lhL += +r.Lahir_L || 0; tot.lhP += +r.Lahir_P || 0;
      tot.mtL += +r.Mati_L || 0; tot.mtP += +r.Mati_P || 0;
      tot.dtL += +r.Datang_L || 0; tot.dtP += +r.Datang_P || 0;
      tot.pdL += +r.Pindah_L || 0; tot.pdP += +r.Pindah_P || 0;
      tot.iniL += +r.Ini_L || 0; tot.iniP += +r.Ini_P || 0; tot.iniJ += +r.Ini_Jml || 0;

      return '<tr>' +
        '<td><b>' + esc(r.Desa) + '</b></td>' +
        '<td class="tabular">' + esc(r.RT_RW) + '</td>' +
        '<td class="num">' + fmtNum(r.Lalu_L) + '</td>' +
        '<td class="num">' + fmtNum(r.Lalu_P) + '</td>' +
        '<td class="num"><b>' + fmtNum(r.Lalu_Jml) + '</b></td>' +
        '<td class="num c-lahir">' + fmtNum(r.Lahir_L) + '</td>' +
        '<td class="num c-lahir">' + fmtNum(r.Lahir_P) + '</td>' +
        '<td class="num c-mati">' + fmtNum(r.Mati_L) + '</td>' +
        '<td class="num c-mati">' + fmtNum(r.Mati_P) + '</td>' +
        '<td class="num c-datang">' + fmtNum(r.Datang_L) + '</td>' +
        '<td class="num c-datang">' + fmtNum(r.Datang_P) + '</td>' +
        '<td class="num c-pindah">' + fmtNum(r.Pindah_L) + '</td>' +
        '<td class="num c-pindah">' + fmtNum(r.Pindah_P) + '</td>' +
        '<td class="num col-ini">' + fmtNum(r.Ini_L) + '</td>' +
        '<td class="num col-ini">' + fmtNum(r.Ini_P) + '</td>' +
        '<td class="num col-ini">' + fmtNum(r.Ini_Jml) + '</td>' +
        '<td><div class="row-actions">' +
          '<button type="button" class="icon-btn sm" title="Edit Data" data-edit="Kependudukan" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-edit"/></svg></button>' +
          '<button type="button" class="icon-btn sm danger" title="Hapus Data" data-del="Kependudukan" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-trash"/></svg></button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    el('viewCanvas').innerHTML =
      '<div class="module-card">' +
        '<div class="module-header">' +
          '<div>' +
            '<div class="module-kicker"><span class="pill-badge violet">MODUL KEPENDUDUKAN</span><span class="card-sub">Kecamatan Mataraman • Kab. Banjar</span></div>' +
            '<h2 class="module-h2">REKAPITULASI KEPENDUDUKAN BULANAN</h2>' +
          '</div>' +
          '<div class="module-actions">' +
            '<button type="button" class="btn btn-cyan-outline" id="btnCopyPrevMonth"><svg class="ic sm"><use href="#ic-copy"/></svg> Salin Saldo Bulan Lalu</button>' +
            '<button type="button" class="btn btn-emerald-outline" data-export="Kependudukan"><svg class="ic sm"><use href="#ic-download"/></svg> Export Excel (.xlsx)</button>' +
            '<button type="button" class="btn btn-violet" data-add="Kependudukan"><svg class="ic sm"><use href="#ic-plus"/></svg> Tambah Data RT/RW</button>' +
          '</div>' +
        '</div>' +

        '<div class="filter-grid">' +
          '<div class="filter-field"><label for="fPeriodePop">Periode Bulan</label>' +
            '<input type="month" id="fPeriodePop" value="' + esc(State.periode) + '"></div>' +
          '<div class="filter-field"><label for="fSearchMod">Pencarian Cepat</label>' +
            '<input type="text" id="fSearchMod" placeholder="Cari RT/RW, Desa, atau Keterangan..." value="' + esc(State.search) + '"></div>' +
        '</div>' +

        '<div class="formula-banner">' +
          '<div class="formula-left">' +
            '<div><div class="formula-kicker">RUMUS KALKULASI OTOMATIS REAL-TIME</div>' +
            '<div class="formula-eq">Penduduk Bulan Ini = Bulan Lalu + Lahir + Datang − Meninggal − Pindah</div></div>' +
          '</div>' +
          '<div class="formula-total"><div class="card-sub">TOTAL TERDATA (' + esc(State.periode) + ')</div><div class="val tabular">' + fmtNum(tot.iniJ) + ' Jiwa</div></div>' +
        '</div>' +

        '<div class="table-wrap">' +
          '<table class="data-table excel-grid" id="activeModuleTable">' +
            '<thead>' +
              '<tr>' +
                '<th rowspan="2">Desa</th>' +
                '<th rowspan="2">RT/RW</th>' +
                '<th colspan="3" class="grp-center">Penduduk Bulan Lalu</th>' +
                '<th colspan="8" class="grp-center">Perkembangan Bulan Ini</th>' +
                '<th colspan="3" class="grp-center">Penduduk Bulan Ini</th>' +
                '<th rowspan="2">Aksi</th>' +
              '</tr>' +
              '<tr>' +
                '<th class="num">L</th><th class="num">P</th><th class="num">Jml</th>' +
                '<th class="num">Lahir L</th><th class="num">Lahir P</th>' +
                '<th class="num">Mati L</th><th class="num">Mati P</th>' +
                '<th class="num">Datang L</th><th class="num">Datang P</th>' +
                '<th class="num">Pindah L</th><th class="num">Pindah P</th>' +
                '<th class="num">L</th><th class="num">P</th><th class="num">Jml</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' + (tbody || '<tr><td colspan="17"><div class="empty-state">Belum ada data kependudukan pada periode <b>' + esc(State.periode) + '</b>. Klik <b>Salin Saldo Bulan Lalu</b> atau <b>+ Tambah Data RT/RW</b>.</div></td></tr>') + '</tbody>' +
            '<tfoot><tr>' +
              '<td colspan="2">TOTAL AKUMULASI</td>' +
              '<td class="num">' + fmtNum(tot.laluL) + '</td><td class="num">' + fmtNum(tot.laluP) + '</td><td class="num">' + fmtNum(tot.laluJ) + '</td>' +
              '<td class="num c-lahir">' + fmtNum(tot.lhL) + '</td><td class="num c-lahir">' + fmtNum(tot.lhP) + '</td>' +
              '<td class="num c-mati">' + fmtNum(tot.mtL) + '</td><td class="num c-mati">' + fmtNum(tot.mtP) + '</td>' +
              '<td class="num c-datang">' + fmtNum(tot.dtL) + '</td><td class="num c-datang">' + fmtNum(tot.dtP) + '</td>' +
              '<td class="num c-pindah">' + fmtNum(tot.pdL) + '</td><td class="num c-pindah">' + fmtNum(tot.pdP) + '</td>' +
              '<td class="num">' + fmtNum(tot.iniL) + '</td><td class="num">' + fmtNum(tot.iniP) + '</td><td class="num">' + fmtNum(tot.iniJ) + '</td>' +
              '<td></td>' +
            '</tr></tfoot>' +
          '</table>' +
        '</div>' +
      '</div>';
  }

  /* =========================================================
     VIEW 3: PEMERINTAH DESA (APARATUR & BPD) DAN 7 MODUL LKD (+ NAMA KARANG TARUNA)
     ========================================================= */
  function renderPersonelAtauLkd(modul) {
    var isPemdes = (modul === 'Aparatur' || modul === 'Kelembagaan_BPD');
    var lkdMeta = LKD_TABS.filter(function (t) { return t.id === modul; })[0];

    el('pageTitle').textContent = isPemdes
      ? (modul === 'Aparatur' ? 'APARATUR PEMERINTAH DESA' : 'KELEMBAGAAN BPD')
      : ('LEMBAGA KEMASYARAKATAN DESA — ' + lkdMeta.label.toUpperCase());
    el('pageSubtitle').textContent = isPemdes
      ? 'Manajemen biodata perangkat desa, jabatan baku, status aktif, dan arsip SK PDF (Maks. 10 MB)'
      : 'Mendukung pewarisan SK Kolektif Desa otomatis dan unggah PDF bertahap hingga 10 MB';

    var list = rowsOf(modul).filter(function (r) {
      if (modul === 'Aparatur' && State.statusFilter !== 'ALL' && String(r.Status) !== State.statusFilter) return false;
      return matchSearch(r, State.search);
    });

    var tabsHtml = '';
    if (isPemdes) {
      tabsHtml = '<div class="tab-strip">' +
        '<button type="button" class="tab-pill' + (modul === 'Aparatur' ? ' active' : '') + '" data-nav="Aparatur">Aparat Desa</button>' +
        '<button type="button" class="tab-pill' + (modul === 'Kelembagaan_BPD' ? ' active' : '') + '" data-nav="Kelembagaan_BPD">Kelembagaan BPD</button>' +
      '</div>';
    } else {
      tabsHtml = '<div class="tab-strip">' +
        LKD_TABS.map(function (t) {
          return '<button type="button" class="tab-pill' + (t.id === modul ? ' active' : '') + '" data-nav="' + t.id + '">' + esc(t.label) + '</button>';
        }).join('') +
      '</div>';
    }

    var unitCol = lkdMeta ? lkdMeta.unitCol : null;
    var unitHeader = unitCol ? ('<th>' + esc(lkdMeta.unitLabel) + '</th>') : '';
    var statusHeader = modul === 'Aparatur' ? '<th>Status</th>' : '';

    var tbody = list.map(function (r) {
      var nikVal = modul === 'Aparatur' ? r.NIK_NIPD : r.NIK;
      var unitTd = unitCol ? ('<td><span class="pill-badge violet">' + esc(r[unitCol] || '-') + '</span></td>') : '';
      var statusTd = modul === 'Aparatur'
        ? ('<td><span class="pill-badge ' + (r.Status === 'Non-Aktif' ? 'danger' : 'ok') + '">' + esc(r.Status || 'Aktif') + '</span></td>')
        : '';
      var skLink = r.File_SK_URL
        ? '<a class="btn btn-sm btn-cyan-outline" href="' + esc(r.File_SK_URL) + '" target="_blank" rel="noopener">Lihat SK PDF ↗</a>'
        : '<span class="card-sub">Belum ada PDF</span>';

      return '<tr>' +
        '<td class="tabular"><small>' + esc(r.ID) + '</small></td>' +
        '<td><b>' + esc(r.Desa) + '</b></td>' +
        unitTd +
        '<td><b>' + esc(r.Nama) + '</b><div class="card-sub tabular">NIK: ' + esc(nikVal || '-') + ' • ' + esc(r.JK || '-') + '</div></td>' +
        '<td><span class="pill-badge teal">' + esc(r.Jabatan || '-') + '</span><div class="card-sub">' + esc(r.Pendidikan || '-') + '</div></td>' +
        '<td><div class="tabular">' + esc(r.No_SK || '-') + '</div><div class="card-sub tabular">' + esc(r.Tgl_SK || '-') + '</div></td>' +
        '<td class="tabular">' + esc(r.No_HP || '-') + '</td>' +
        statusTd +
        '<td>' + skLink + '</td>' +
        '<td><div class="row-actions">' +
          '<button type="button" class="icon-btn sm" title="Edit" data-edit="' + modul + '" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-edit"/></svg></button>' +
          '<button type="button" class="icon-btn sm danger" title="Hapus" data-del="' + modul + '" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-trash"/></svg></button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    var colSpan = 8 + (unitCol ? 1 : 0) + (modul === 'Aparatur' ? 1 : 0);

    el('viewCanvas').innerHTML =
      '<div class="module-card">' +
        tabsHtml +
        '<div class="module-header">' +
          '<div>' +
            '<div class="module-kicker"><span class="pill-badge ' + (isPemdes ? 'teal' : 'violet') + '">' + (isPemdes ? 'PEMERINTAH DESA' : '7 MODUL LKD • SK KOLEKTIF') + '</span></div>' +
            '<h2 class="module-h2">' + esc(isPemdes ? (modul === 'Aparatur' ? 'Daftar Aparatur Pemerintah Desa' : 'Daftar Anggota BPD') : ('Daftar Pengurus ' + lkdMeta.label)) + '</h2>' +
          '</div>' +
          '<div class="module-actions">' +
            '<button type="button" class="btn btn-emerald-outline" data-export="' + modul + '"><svg class="ic sm"><use href="#ic-download"/></svg> Export Excel (.xlsx)</button>' +
            '<button type="button" class="btn btn-violet" data-add="' + modul + '"><svg class="ic sm"><use href="#ic-plus"/></svg> Tambah ' + esc(lkdMeta ? lkdMeta.label : 'Personel') + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="filter-grid">' +
          '<div class="filter-field"><label for="fSearchMod">Pencarian Instan</label>' +
            '<input type="text" id="fSearchMod" placeholder="Cari Nama, NIK, Jabatan' + (unitCol ? (', ' + lkdMeta.unitLabel) : '') + ', No. SK..." value="' + esc(State.search) + '"></div>' +
          (modul === 'Aparatur'
            ? '<div class="filter-field"><label for="fStatusApr">Filter Status</label><select id="fStatusApr">' +
                '<option value="ALL"' + (State.statusFilter === 'ALL' ? ' selected' : '') + '>Semua Status</option>' +
                '<option value="Aktif"' + (State.statusFilter === 'Aktif' ? ' selected' : '') + '>Aktif</option>' +
                '<option value="Non-Aktif"' + (State.statusFilter === 'Non-Aktif' ? ' selected' : '') + '>Non-Aktif</option>' +
              '</select></div>'
            : '') +
        '</div>' +

        '<div class="table-wrap">' +
          '<table class="data-table" id="activeModuleTable">' +
            '<thead><tr>' +
              '<th>ID</th><th>Desa</th>' + unitHeader +
              '<th>Nama &amp; NIK</th><th>Jabatan &amp; Pendidikan</th>' +
              '<th>Nomor &amp; Tgl SK</th><th>No. HP</th>' + statusHeader +
              '<th>Dokumen SK</th><th>Aksi</th>' +
            '</tr></thead>' +
            '<tbody>' + (tbody || '<tr><td colspan="' + colSpan + '"><div class="empty-state">Belum ada data terdaftar untuk filter ini.</div></td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';
  }

  /* =========================================================
     VIEW 4: PROFIL DESA, INOVASI, BUDAYA, KEARSIPAN & KELOLA AKUN 15 DESA
     ========================================================= */
  function renderDokumenDanArsip(modul) {
    var isArsip = modul === 'Save_Arsip';
    var meta = isArsip
      ? { title: 'ARSIP DIGITAL (PERDES & SURAT KEPUTUSAN)', kicker: 'MODUL LAINNYA • ARSIP DIGITAL', sub: 'Pengelolaan Peraturan Desa (Perdes), SK Desa, dan SK Kecamatan (PDF Maks. 10 MB)' }
      : DOKUMEN_META[modul];

    el('pageTitle').textContent = meta.title;
    el('pageSubtitle').textContent = meta.sub;

    var tabModuls = [
      { id: 'Inovasi_Desa', label: 'Inovasi Desa' },
      { id: 'Kesenian_Budaya', label: 'Kesenian & Budaya' },
      { id: 'Save_Arsip', label: 'Arsip Digital' },
      { id: 'Prodeskel', label: 'Prodeskel' },
      { id: 'Evdeskel', label: 'Evdeskel' }
    ];

    var list = rowsOf(modul).filter(function (r) { return matchSearch(r, State.search); });

    var tableHtml = '';
    if (isArsip) {
      var rowsArsip = list.map(function (r) {
        var badgeCls = r.Jenis_Surat === 'Perdes' ? 'ok' : (r.Jenis_Surat === 'SK Kec' ? 'warn' : 'teal');
        var pdfBtn = r.File_PDF_URL
          ? '<a class="btn btn-sm btn-cyan-outline" href="' + esc(r.File_PDF_URL) + '" target="_blank" rel="noopener">Buka PDF ↗</a>'
          : '<span class="card-sub">-</span>';
        return '<tr>' +
          '<td class="tabular"><b>' + esc(r.Nomor_Surat) + '</b><div class="card-sub">' + esc(r.ID) + '</div></td>' +
          '<td><span class="pill-badge ' + badgeCls + '">' + esc(r.Jenis_Surat) + '</span></td>' +
          '<td class="tabular">' + esc(r.Tanggal_Surat || '-') + '</td>' +
          '<td><b>' + esc(r.Tentang_Perihal) + '</b></td>' +
          '<td>' + esc(r.Desa) + '</td>' +
          '<td>' + pdfBtn + '</td>' +
          '<td><div class="row-actions">' +
            '<button type="button" class="icon-btn sm" title="Edit" data-edit="Save_Arsip" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-edit"/></svg></button>' +
            '<button type="button" class="icon-btn sm danger" title="Hapus" data-del="Save_Arsip" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-trash"/></svg></button>' +
          '</div></td>' +
        '</tr>';
      }).join('');

      tableHtml = '<table class="data-table" id="activeModuleTable"><thead><tr>' +
        '<th>Nomor Surat</th><th>Jenis</th><th>Tanggal</th><th>Tentang / Perihal</th><th>Desa / Instansi</th><th>PDF</th><th>Aksi</th>' +
        '</tr></thead><tbody>' + (rowsArsip || '<tr><td colspan="7"><div class="empty-state">Belum ada dokumen arsip.</div></td></tr>') + '</tbody></table>';
    } else {
      var rowsDok = list.map(function (r) {
        var pdfBtn = r.File_PDF_URL
          ? '<a class="btn btn-sm btn-cyan-outline" href="' + esc(r.File_PDF_URL) + '" target="_blank" rel="noopener">Buka PDF ↗</a>'
          : '<span class="card-sub">-</span>';
        return '<tr>' +
          '<td class="tabular"><small>' + esc(r.ID) + '</small></td>' +
          '<td><b>' + esc(r.Desa) + '</b></td>' +
          '<td class="tabular"><span class="pill-badge violet">' + esc(r.Tahun || '-') + '</span></td>' +
          '<td><b>' + esc(r.Judul_Informasi) + '</b></td>' +
          '<td>' + esc(r.Keterangan || '-') + '</td>' +
          '<td>' + pdfBtn + '</td>' +
          '<td><div class="row-actions">' +
            '<button type="button" class="icon-btn sm" title="Edit" data-edit="' + modul + '" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-edit"/></svg></button>' +
            '<button type="button" class="icon-btn sm danger" title="Hapus" data-del="' + modul + '" data-id="' + esc(r.ID) + '"><svg class="ic sm"><use href="#ic-trash"/></svg></button>' +
          '</div></td>' +
        '</tr>';
      }).join('');

      tableHtml = '<table class="data-table" id="activeModuleTable"><thead><tr>' +
        '<th>ID</th><th>Desa</th><th>Tahun</th><th>Judul / Nama Informasi</th><th>Keterangan</th><th>Dokumen PDF</th><th>Aksi</th>' +
        '</tr></thead><tbody>' + (rowsDok || '<tr><td colspan="7"><div class="empty-state">Belum ada dokumen pada modul ini.</div></td></tr>') + '</tbody></table>';
    }

    var leftCard =
      '<div class="module-card">' +
        '<div class="tab-strip">' +
          tabModuls.map(function (t) {
            return '<button type="button" class="tab-pill' + (t.id === modul ? ' active' : '') + '" data-nav="' + t.id + '">' + esc(t.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="module-header">' +
          '<div><div class="module-kicker"><span class="pill-badge teal">' + esc(meta.kicker) + '</span></div>' +
          '<h2 class="module-h2">' + esc(isArsip ? 'Arsip Peraturan & Surat Keputusan' : meta.title) + '</h2></div>' +
          '<div class="module-actions">' +
            '<button type="button" class="btn btn-emerald-outline" data-export="' + modul + '"><svg class="ic sm"><use href="#ic-download"/></svg> Export Excel (.xlsx)</button>' +
            '<button type="button" class="btn btn-violet" data-add="' + modul + '"><svg class="ic sm"><use href="#ic-plus"/></svg> Tambah Dokumen</button>' +
          '</div>' +
        '</div>' +
        '<div class="filter-grid"><div class="filter-field"><label for="fSearchMod">Pencarian Cepat</label>' +
          '<input type="text" id="fSearchMod" placeholder="Cari Nomor Surat, Judul, Perihal, atau Desa..." value="' + esc(State.search) + '"></div></div>' +
        '<div class="table-wrap">' + tableHtml + '</div>' +
      '</div>';

    el('viewCanvas').innerHTML = leftCard;
  }

  function buildAccountPanelHtml() {
    var users = (State.db.users || []).filter(function (u) { return u.Role === 'Desa'; });
    var aktifCount = users.filter(function (u) { return u.Status_Akun === 'Aktif'; }).length;

    var items = users.map(function (u) {
      var isOn = u.Status_Akun === 'Aktif';
      return '<div class="account-item">' +
        '<div class="acc-meta">' +
          '<div class="acc-desa">Desa ' + esc(u.Desa) + ' <span class="pill-badge ' + (isOn ? 'ok' : 'warn') + '">' + esc(u.Status_Akun) + '</span></div>' +
          '<div class="acc-user">' + esc(u.Username) + ' • ' + esc(u.Nama_Lengkap || '-') + '</div>' +
        '</div>' +
        '<div class="acc-controls">' +
          '<button type="button" class="btn btn-sm btn-amber-outline" data-reset-user="' + esc(u.ID) + '">Reset Password</button>' +
          '<button type="button" class="switch' + (isOn ? ' on' : '') + '" title="Aktif / Non-Aktif" aria-label="Ubah status akun ' + esc(u.Username) + '" data-toggle-user="' + esc(u.ID) + '"><i></i></button>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="module-card">' +
      '<div class="card-head">' +
        '<div><h2 class="card-title">KELOLA AKUN 15 DESA</h2>' +
        '<p class="card-sub">Aktif: ' + aktifCount + ' / ' + users.length + ' Akun Operator Desa</p></div>' +
        '<span class="pill-badge violet">Super User</span>' +
      '</div>' +
      '<button type="button" class="btn btn-outline btn-sm" id="btnAddOperator"><svg class="ic sm"><use href="#ic-plus"/></svg> Tambah Operator Baru</button>' +
      '<div class="account-list">' + (items || '<div class="card-sub">Belum ada akun desa.</div>') + '</div>' +
    '</div>';
  }

  function renderKelolaAkunFull() {
    el('pageTitle').textContent = 'MANAJEMEN AKUN OPERATOR 15 DESA';
    el('pageSubtitle').textContent = 'Kelola akses login, reset kata sandi ter-hash di Script Properties, dan pantau sesi operator desa';
    el('viewCanvas').innerHTML = buildAccountPanelHtml();
  }

  /* =========================================================
     VIEW 5: MIGRASI DATABASE SPREADSHEET AMAN & UBAH SANDI
     ========================================================= */
  function renderMigrasiDb() {
    el('pageTitle').textContent = 'MIGRASI & SINKRONISASI DATABASE SPREADSHEET';
    el('pageSubtitle').textContent = 'Impor data dari Spreadsheet versi lama secara aman (Dry-Run & Upsert Idempoten tanpa menyentuh file lama)';

    var prev = State.migrasiPreview;
    var hasilHtml = '';
    if (prev) {
      var rows = (prev.details || []).map(function (d) {
        return '<tr><td><b>' + esc(d.sheet) + '</b></td>' +
          '<td>' + (d.ditemukan ? '<span class="pill-badge ok">Ditemukan</span>' : '<span class="pill-badge muted">Tidak Ada</span>') + '</td>' +
          '<td class="tabular">+' + fmtNum(d.inserted) + '</td>' +
          '<td class="tabular">~' + fmtNum(d.updated) + '</td>' +
          '<td class="tabular">' + fmtNum(d.skipped) + '</td></tr>';
      }).join('');
      hasilHtml =
        '<div class="formula-banner" style="margin-top:10px">' +
          '<div><div class="formula-kicker">' + (prev.dryRun ? 'HASIL SIMULASI PINDAI (DRY-RUN — BELUM DITULIS)' : 'SINKRONISASI SELESAI') + '</div>' +
          '<div class="formula-eq">Sumber: ' + esc(prev.sourceTitle) + ' • Ditambah: +' + fmtNum(prev.totalInserted) + ' | Diperbarui: ~' + fmtNum(prev.totalUpdated) + ' | Dilewati: ' + fmtNum(prev.totalSkipped) + '</div></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama Sheet</th><th>Status</th><th>Baris Baru</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }

    el('viewCanvas').innerHTML =
      '<div class="module-card">' +
        '<div class="module-kicker"><span class="pill-badge violet">GAS-MIGRASI-DATABASE</span></div>' +
        '<h2 class="module-h2">Pindai &amp; Impor Database Spreadsheet Lama</h2>' +
        '<p class="card-sub">Spreadsheet lama hanya dibaca berdasarkan pencocokan nama kolom (header). Aman dijalankan berulang kali (Delta-Sync) tanpa risiko data ganda.</p>' +
        '<div class="form-group"><label for="inSourceSs">ID atau URL Google Spreadsheet Lama</label>' +
          '<input type="text" id="inSourceSs" placeholder="Contoh: https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz.../edit"></div>' +
        '<div class="module-actions">' +
          '<button type="button" class="btn btn-cyan-outline" id="btnMigPreview"><svg class="ic sm"><use href="#ic-search"/></svg> 1. Pindai Simulasi (Dry-Run)</button>' +
          '<button type="button" class="btn btn-violet" id="btnMigExec"><svg class="ic sm"><use href="#ic-database"/></svg> 2. Jalankan Impor / Delta-Sync</button>' +
        '</div>' +
        hasilHtml +
      '</div>';
  }

  function renderUbahSandi() {
    el('pageTitle').textContent = 'KEAMANAN AKUN & UBAH KATA SANDI';
    el('pageSubtitle').textContent = 'Kata sandi diamankan dengan hash HMAC-SHA256 iteratif + salt di Script Properties';
    el('viewCanvas').innerHTML =
      '<div class="module-card" style="max-width:520px">' +
        '<h2 class="module-h2">Ubah Kata Sandi Pribadi</h2>' +
        '<form id="formChangePass">' +
          '<div class="form-group"><label for="cpOld">Kata Sandi Saat Ini</label><input type="password" id="cpOld" required></div>' +
          '<div class="form-group"><label for="cpNew">Kata Sandi Baru (Min. 6 Karakter)</label><input type="password" id="cpNew" minlength="6" required></div>' +
          '<button type="submit" class="btn btn-violet">Simpan Kata Sandi Baru</button>' +
        '</form>' +
      '</div>';
  }

  function renderCurrentRoute() {
    if (!State.user) return;
    var r = State.route;
    if (r === 'dashboard') renderDashboard();
    else if (r === 'Kependudukan') renderKependudukan();
    else if (r === 'Aparatur' || r === 'Kelembagaan_BPD' || LKD_TABS.some(function (t) { return t.id === r; })) renderPersonelAtauLkd(r);
    else if (['Save_Arsip', 'Prodeskel', 'Evdeskel', 'Inovasi_Desa', 'Kesenian_Budaya'].indexOf(r) > -1) renderDokumenDanArsip(r);
    else if (r === 'Kelola_Akun') renderKelolaAkunFull();
    else if (r === 'Migrasi_DB') renderMigrasiDb();
    else if (r === 'Ubah_Sandi') renderUbahSandi();
    else renderDashboard();
  }

  /* =========================================================
     MODAL FORM DINAMIS, PEWARISAN SK KOLEKTIF & CHUNKED UPLOAD PDF 10 MB
     ========================================================= */
  var ModalCtx = { modul: '', record: null, pendingFile: null, uploadedUrl: '' };

  function desaOptionsHtml(selectedDesa) {
    if (State.user.role === 'Desa') {
      return '<option value="' + esc(State.user.desa) + '" selected>' + esc(State.user.desa) + '</option>';
    }
    var def = selectedDesa || (State.wilayah !== 'ALL' ? State.wilayah : DESA_RESMI[0]);
    return DESA_RESMI.map(function (d) {
      return '<option value="' + esc(d) + '"' + (d === def ? ' selected' : '') + '>' + esc(d) + '</option>';
    }).join('');
  }

  function cariReferensiKolektif(modul, desa) {
    var rows = (State.db.tables[modul] || []).filter(function (r) { return r.Desa === desa; });
    var skRow = null;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i].File_SK_URL) { skRow = rows[i]; break; }
    }
    var lastRow = rows.length ? rows[rows.length - 1] : null;
    return { skRow: skRow, lastRow: lastRow };
  }

  function pdfDropzoneHtml(existingUrl, label) {
    return '<div class="span-2">' +
      '<label style="font-size:13px;font-weight:600;display:block;margin-bottom:6px">' + esc(label || 'Unggah Dokumen PDF (Format PDF, Maks. 10 MB)') + '</label>' +
      '<div class="pdf-dropzone" id="pdfDropzone" tabindex="0" role="button" aria-label="Pilih berkas PDF maksimal 10 MB">' +
        '<input type="file" id="inPdfFile" accept="application/pdf,.pdf" hidden>' +
        '<div class="drop-icon"><svg class="ic"><use href="#ic-upload"/></svg></div>' +
        '<div><b>Seret &amp; lepas file PDF di sini, atau <span style="color:var(--cyan);text-decoration:underline">pilih file</span></b></div>' +
        '<div class="card-sub">Mendukung unggahan bertahap (chunked upload) hingga 10 MB (10.485.760 bytes)</div>' +
        '<div id="pdfSelectedInfo" class="upload-prog-box" ' + (existingUrl ? '' : 'hidden') + '>' +
          '<div class="upload-prog-meta"><span id="pdfFileName" style="color:var(--cyan)">' + (existingUrl ? 'Dokumen PDF tersimpan (klik Simpan atau pilih file baru untuk mengganti)' : '') + '</span><span id="pdfProgText" class="tabular">Siap</span></div>' +
          '<div class="upload-prog-bar"><i id="pdfProgFill" style="width:' + (existingUrl ? '100%' : '0%') + '"></i></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function bukaModalCrud(modul, idEdit) {
    var rec = idEdit ? (State.db.tables[modul] || []).filter(function (r) { return r.ID === idEdit; })[0] : null;
    ModalCtx = { modul: modul, record: rec || null, pendingFile: null, uploadedUrl: rec ? (rec.File_SK_URL || rec.File_PDF_URL || '') : '' };

    var isDesaLocked = State.user.role === 'Desa' ? ' disabled' : '';
    var body = el('modalBody');
    var title = (rec ? 'Edit ' : 'Tambah ') + modul.replace(/_/g, ' ');

    if (modul === 'Kependudukan') {
      title = (rec ? 'Edit' : 'Tambah') + ' Rekap Kependudukan RT/RW';
      var r = rec || { Periode: State.periode, RT_RW: '', Lalu_L: 0, Lalu_P: 0, Lahir_L: 0, Lahir_P: 0, Mati_L: 0, Mati_P: 0, Datang_L: 0, Datang_P: 0, Pindah_L: 0, Pindah_P: 0, Keterangan: '' };
      body.innerHTML =
        '<div class="form-grid-3">' +
          '<div class="form-group"><label>Desa <span class="req">*</span></label><select name="Desa"' + isDesaLocked + '>' + desaOptionsHtml(r.Desa) + '</select></div>' +
          '<div class="form-group"><label>Periode Bulan <span class="req">*</span></label><input type="month" name="Periode" value="' + esc(r.Periode || State.periode) + '" required></div>' +
          '<div class="form-group"><label>RT / RW <span class="req">*</span></label><input type="text" name="RT_RW" placeholder="RT 01/01" value="' + esc(r.RT_RW || '') + '" required></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="form-group"><label>Bulan Lalu (Laki-laki)</label><input type="number" min="0" name="Lalu_L" class="pop-calc" value="' + (+r.Lalu_L || 0) + '"></div>' +
          '<div class="form-group"><label>Bulan Lalu (Perempuan)</label><input type="number" min="0" name="Lalu_P" class="pop-calc" value="' + (+r.Lalu_P || 0) + '"></div>' +
          '<div class="form-group"><label>Lahir (L)</label><input type="number" min="0" name="Lahir_L" class="pop-calc" value="' + (+r.Lahir_L || 0) + '"></div>' +
          '<div class="form-group"><label>Lahir (P)</label><input type="number" min="0" name="Lahir_P" class="pop-calc" value="' + (+r.Lahir_P || 0) + '"></div>' +
          '<div class="form-group"><label>Meninggal (L)</label><input type="number" min="0" name="Mati_L" class="pop-calc" value="' + (+r.Mati_L || 0) + '"></div>' +
          '<div class="form-group"><label>Meninggal (P)</label><input type="number" min="0" name="Mati_P" class="pop-calc" value="' + (+r.Mati_P || 0) + '"></div>' +
          '<div class="form-group"><label>Datang (L)</label><input type="number" min="0" name="Datang_L" class="pop-calc" value="' + (+r.Datang_L || 0) + '"></div>' +
          '<div class="form-group"><label>Datang (P)</label><input type="number" min="0" name="Datang_P" class="pop-calc" value="' + (+r.Datang_P || 0) + '"></div>' +
          '<div class="form-group"><label>Pindah (L)</label><input type="number" min="0" name="Pindah_L" class="pop-calc" value="' + (+r.Pindah_L || 0) + '"></div>' +
          '<div class="form-group"><label>Pindah (P)</label><input type="number" min="0" name="Pindah_P" class="pop-calc" value="' + (+r.Pindah_P || 0) + '"></div>' +
        '</div>' +
        '<div class="collective-banner" id="popCalcPreview"></div>' +
        '<div class="form-group"><label>Keterangan</label><input type="text" name="Keterangan" value="' + esc(r.Keterangan || '') + '"></div>';
      setTimeout(hitungPreviewPopModal, 0);
    } else if (modul === 'Aparatur' || modul === 'Kelembagaan_BPD' || LKD_TABS.some(function (t) { return t.id === modul; })) {
      var lkd = LKD_TABS.filter(function (t) { return t.id === modul; })[0];
      title = (rec ? 'Edit ' : 'Tambah ') + (lkd ? ('Pengurus ' + lkd.label) : (modul === 'Aparatur' ? 'Aparatur Desa' : 'Anggota BPD'));
      var p = rec || {};
      var nikName = modul === 'Aparatur' ? 'NIK_NIPD' : 'NIK';

      var jabatanField = '';
      if (modul === 'Aparatur') {
        jabatanField = '<select name="Jabatan">' + JABATAN_APARATUR.map(function (j) { return '<option value="' + esc(j) + '"' + (p.Jabatan === j ? ' selected' : '') + '>' + esc(j) + '</option>'; }).join('') + '</select>';
      } else if (modul === 'Kelembagaan_BPD') {
        jabatanField = '<select name="Jabatan">' + JABATAN_BPD.map(function (j) { return '<option value="' + esc(j) + '"' + (p.Jabatan === j ? ' selected' : '') + '>' + esc(j) + '</option>'; }).join('') + '</select>';
      } else if (modul === 'Rukun_Tetangga') {
        jabatanField = '<select name="Jabatan">' + JABATAN_RT.map(function (j) { return '<option value="' + esc(j) + '"' + (p.Jabatan === j ? ' selected' : '') + '>' + esc(j) + '</option>'; }).join('') + '</select>';
      } else if (modul === 'Linmas') {
        jabatanField = '<input type="text" name="Jabatan" value="Linmas" readonly>';
      } else {
        jabatanField = '<input type="text" name="Jabatan" placeholder="Contoh: Ketua Umum / Sekretaris / Anggota" value="' + esc(p.Jabatan || '') + '" required>';
      }

      var unitFieldHtml = '';
      if (lkd && lkd.unitCol) {
        unitFieldHtml = '<div class="form-group"><label>' + esc(lkd.unitLabel) + (lkd.requireUnit ? ' <span class="req">*</span>' : '') + '</label>' +
          '<input type="text" name="' + lkd.unitCol + '" id="inUnitLkd" placeholder="Contoh: KT Tunas Muda Bakti" value="' + esc(p[lkd.unitCol] || '') + '"' + (lkd.requireUnit ? ' required' : '') + '></div>';
      }

      body.innerHTML =
        '<div class="form-grid-2">' +
          unitFieldHtml +
          '<div class="form-group"><label>Desa <span class="req">*</span></label><select name="Desa" id="selModalDesa"' + isDesaLocked + '>' + desaOptionsHtml(p.Desa) + '</select></div>' +
          '<div class="form-group"><label>Nama Lengkap <span class="req">*</span></label><input type="text" name="Nama" value="' + esc(p.Nama || '') + '" required></div>' +
          '<div class="form-group"><label>Jabatan / Peran <span class="req">*</span></label>' + jabatanField + '</div>' +
          '<div class="form-group"><label>' + (modul === 'Aparatur' ? 'NIK / NIPD' : 'NIK') + '</label><input type="text" name="' + nikName + '" value="' + esc(p[nikName] || '') + '"></div>' +
          '<div class="form-group"><label>Jenis Kelamin</label><select name="JK"><option value="L"' + (p.JK === 'P' ? '' : ' selected') + '>Laki-laki (L)</option><option value="P"' + (p.JK === 'P' ? ' selected' : '') + '>Perempuan (P)</option></select></div>' +
          ((modul === 'Aparatur' || modul === 'Kelembagaan_BPD') ? '<div class="form-group"><label>Tempat Lahir</label><input type="text" name="Tempat_Lahir" value="' + esc(p.Tempat_Lahir || '') + '"></div>' : '') +
          '<div class="form-group"><label>Tanggal Lahir</label><input type="date" name="Tgl_Lahir" value="' + esc(p.Tgl_Lahir || '') + '"></div>' +
          '<div class="form-group"><label>Pendidikan</label><select name="Pendidikan">' + PENDIDIKAN_OPSI.map(function (pd) { return '<option value="' + pd + '"' + (p.Pendidikan === pd ? ' selected' : '') + '>' + pd + '</option>'; }).join('') + '</select></div>' +
          '<div class="form-group"><label>Nomor SK</label><input type="text" name="No_SK" id="inModalNoSk" value="' + esc(p.No_SK || '') + '"></div>' +
          '<div class="form-group"><label>Tanggal SK</label><input type="date" name="Tgl_SK" id="inModalTglSk" value="' + esc(p.Tgl_SK || '') + '"></div>' +
          '<div class="form-group"><label>Nomor HP / WA</label><input type="text" name="No_HP" value="' + esc(p.No_HP || '') + '"></div>' +
          (modul === 'Aparatur' ? '<div class="form-group"><label>Status Keaktifan</label><select name="Status"><option value="Aktif"' + (p.Status === 'Non-Aktif' ? '' : ' selected') + '>Aktif</option><option value="Non-Aktif"' + (p.Status === 'Non-Aktif' ? ' selected' : '') + '>Non-Aktif</option></select></div>' : '') +
          (lkd ? '<div class="span-2 collective-banner" id="collectiveSkBanner" hidden></div>' : '') +
          pdfDropzoneHtml(ModalCtx.uploadedUrl, 'Unggah Dokumen SK (Format PDF, Maks. 10 MB)') +
        '</div>';

      if (lkd) setTimeout(perbaruiBannerSkKolektif, 0);
    } else if (modul === 'Save_Arsip') {
      title = (rec ? 'Edit' : 'Tambah') + ' Arsip Hukum & Surat Keputusan';
      var a = rec || {};
      var isKecUser = State.user.role === 'Kecamatan';
      var jenisOpts = isKecUser
        ? ['SK Kec', 'Perdes', 'SK Desa']
        : ['Perdes', 'SK Desa'];
      body.innerHTML =
        '<div class="form-grid-2">' +
          '<div class="form-group"><label>Jenis Surat <span class="req">*</span></label><select name="Jenis_Surat" id="selJenisArsip">' +
            jenisOpts.map(function (j) { return '<option value="' + j + '"' + (a.Jenis_Surat === j ? ' selected' : '') + '>' + j + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="form-group" id="wrapDesaArsip"><label>Desa / Instansi</label><select name="Desa"' + isDesaLocked + '>' + desaOptionsHtml(a.Desa) + '</select></div>' +
          '<div class="form-group"><label>Nomor Surat <span class="req">*</span></label><input type="text" name="Nomor_Surat" value="' + esc(a.Nomor_Surat || '') + '" required></div>' +
          '<div class="form-group"><label>Tanggal Surat <span class="req">*</span></label><input type="date" name="Tanggal_Surat" value="' + esc(a.Tanggal_Surat || todayWita()) + '" required></div>' +
          '<div class="form-group span-2"><label>Tentang / Perihal <span class="req">*</span></label><textarea name="Tentang_Perihal" required>' + esc(a.Tentang_Perihal || '') + '</textarea></div>' +
          pdfDropzoneHtml(ModalCtx.uploadedUrl, 'Unggah Berkas Arsip Resmi (PDF Maks. 10 MB)') +
        '</div>';
    } else if (DOKUMEN_META[modul]) {
      var d = rec || { Tahun: currentPeriodeWita().slice(0, 4) };
      title = (rec ? 'Edit ' : 'Tambah ') + DOKUMEN_META[modul].title;
      body.innerHTML =
        '<div class="form-grid-2">' +
          '<div class="form-group"><label>Desa <span class="req">*</span></label><select name="Desa"' + isDesaLocked + '>' + desaOptionsHtml(d.Desa) + '</select></div>' +
          '<div class="form-group"><label>Tahun <span class="req">*</span></label><input type="number" min="2015" max="2035" name="Tahun" value="' + esc(d.Tahun || currentPeriodeWita().slice(0, 4)) + '" required></div>' +
          '<div class="form-group span-2"><label>Judul / Nama Informasi <span class="req">*</span></label><input type="text" name="Judul_Informasi" value="' + esc(d.Judul_Informasi || '') + '" required></div>' +
          '<div class="form-group span-2"><label>Keterangan</label><textarea name="Keterangan">' + esc(d.Keterangan || '') + '</textarea></div>' +
          pdfDropzoneHtml(ModalCtx.uploadedUrl, 'Unggah Dokumen Pendukung (PDF Maks. 10 MB)') +
        '</div>';
    } else if (modul === 'Users') {
      title = 'Tambah Akun Operator Desa Baru';
      body.innerHTML =
        '<div class="form-grid-2">' +
          '<div class="form-group"><label>Wilayah Desa <span class="req">*</span></label><select name="Desa">' + desaOptionsHtml() + '</select></div>' +
          '<div class="form-group"><label>Username Login <span class="req">*</span></label><input type="text" name="Username" placeholder="admin.namadesa" required></div>' +
          '<div class="form-group span-2"><label>Nama Lengkap Operator <span class="req">*</span></label><input type="text" name="Nama_Lengkap" required></div>' +
          '<div class="form-group span-2"><label>Kata Sandi Awal (Opsional — dikosongkan akan dibuat acak aman)</label><input type="text" name="Password" placeholder="Kosongkan untuk sandi acak otomatis"></div>' +
        '</div>';
    }

    el('modalTitle').textContent = title;
    el('modalOverlay').hidden = false;
    body.scrollTop = 0;
    pasangEventDropzone();
  }

  function hitungPreviewPopModal() {
    var box = el('popCalcPreview');
    var form = el('modalForm');
    if (!box || !form) return;
    var g = function (nm) { return Math.max(0, Math.floor(Number((form.elements[nm] && form.elements[nm].value) || 0))); };
    var iniL = g('Lalu_L') + g('Lahir_L') + g('Datang_L') - g('Mati_L') - g('Pindah_L');
    var iniP = g('Lalu_P') + g('Lahir_P') + g('Datang_P') - g('Mati_P') - g('Pindah_P');
    var valid = iniL >= 0 && iniP >= 0;
    box.style.borderColor = valid ? 'rgba(20,184,166,0.45)' : 'var(--danger)';
    box.innerHTML = valid
      ? ('<div><b>Hasil Otomatis Penduduk Bulan Ini:</b> Laki-laki = <b>' + fmtNum(iniL) + '</b> | Perempuan = <b>' + fmtNum(iniP) + '</b> | Total = <b>' + fmtNum(iniL + iniP) + ' Jiwa</b></div>')
      : '<div style="color:var(--danger)"><b>Peringatan:</b> Angka Meninggal/Pindah melebihi jumlah penduduk tersedia (hasil negatif tidak diizinkan).</div>';
  }

  function perbaruiBannerSkKolektif() {
    var banner = el('collectiveSkBanner');
    var selDesa = el('selModalDesa');
    if (!banner || !selDesa) return;
    var desa = selDesa.value;
    var lkd = LKD_TABS.filter(function (t) { return t.id === ModalCtx.modul; })[0];
    var ref = cariReferensiKolektif(ModalCtx.modul, desa);

    /* Auto-fill Nama Karang Taruna / Nama Unit pada mode Tambah jika belum diketik */
    if (!ModalCtx.record && lkd && lkd.unitCol && ref.lastRow && ref.lastRow[lkd.unitCol]) {
      var inUnit = el('inUnitLkd');
      if (inUnit && !inUnit.value) inUnit.value = ref.lastRow[lkd.unitCol];
    }

    if (ref.skRow && !ModalCtx.record) {
      var inNo = el('inModalNoSk'), inTgl = el('inModalTglSk');
      if (inNo && !inNo.value && ref.skRow.No_SK) inNo.value = ref.skRow.No_SK;
      if (inTgl && !inTgl.value && ref.skRow.Tgl_SK) inTgl.value = ref.skRow.Tgl_SK;
      banner.hidden = false;
      banner.innerHTML =
        '<svg class="ic"><use href="#ic-check"/></svg>' +
        '<div><b>SK Kolektif Desa Terdeteksi (' + esc(ref.skRow.No_SK || 'Tersimpan') + ')</b> — Kosongkan unggahan PDF di bawah untuk mewarisi SK Kolektif secara otomatis, atau unggah file baru jika menggunakan SK terpisah.</div>';
    } else {
      banner.hidden = true;
    }
  }

  /* ---------- Validasi Ketat & Chunked Upload PDF Maks. 10 MB ---------- */
  function pilihBerkasPdf(file) {
    if (!file) return;
    var isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      toast('Format ditolak: Hanya dokumen PDF (.pdf) yang diizinkan.', 'err');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      infoDialog('Ukuran File Melebihi 10 MB', 'Berkas <b>' + esc(file.name) + '</b> berukuran <b>' + (file.size / 1048576).toFixed(2) + ' MB</b>.<br>Batas maksimal sistem adalah <b>10 MB (10.485.760 bytes)</b>. Silakan kompres PDF terlebih dahulu.');
      return;
    }
    ModalCtx.pendingFile = file;
    var info = el('pdfSelectedInfo');
    if (info) {
      info.hidden = false;
      el('pdfFileName').textContent = file.name + ' (' + (file.size / 1048576).toFixed(2) + ' MB)';
      el('pdfProgText').textContent = 'Siap diunggah';
      el('pdfProgFill').style.width = '0%';
    }
  }

  function pasangEventDropzone() {
    var dz = el('pdfDropzone');
    var inp = el('inPdfFile');
    if (!dz || !inp) return;
    dz.onclick = function () { inp.click(); };
    dz.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
    inp.onchange = function () { if (inp.files && inp.files[0]) pilihBerkasPdf(inp.files[0]); };
    dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = function () { dz.classList.remove('dragover'); };
    dz.ondrop = function (e) {
      e.preventDefault();
      dz.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        pilihBerkasPdf(e.dataTransfer.files[0]);
      }
    };
  }

  function bufferKeBase64(buf) {
    var bytes = new Uint8Array(buf);
    var bin = '';
    var step = 32768;
    for (var i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(bin);
  }

  async function unggahPdfBertahap(file, modul, desa) {
    var totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_RAW_BYTES));
    var uploadId = 'UP' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var progTxt = el('pdfProgText');
    var progFill = el('pdfProgFill');

    for (var idx = 0; idx < totalChunks; idx++) {
      var start = idx * CHUNK_RAW_BYTES;
      var end = Math.min(file.size, start + CHUNK_RAW_BYTES);
      var sliceBuf = await file.slice(start, end).arrayBuffer();
      var b64Chunk = bufferKeBase64(sliceBuf);

      var pct = Math.round(((idx + 0.6) / totalChunks) * 100);
      if (progTxt) progTxt.textContent = 'Mengunggah Bagian ' + (idx + 1) + '/' + totalChunks + ' • ' + pct + '%';
      if (progFill) progFill.style.width = pct + '%';

      var res = await API.panggil('upload.chunk', {
        uploadId: uploadId,
        chunkIndex: idx,
        totalChunks: totalChunks,
        totalBytes: file.size,
        fileName: file.name,
        modul: modul,
        desa: desa,
        base64Chunk: b64Chunk
      }, { diam: true });

      var donePct = Math.round(((idx + 1) / totalChunks) * 100);
      if (progTxt) progTxt.textContent = donePct === 100 ? 'Selesai 100% ✓' : ('Mengunggah Bagian ' + (idx + 1) + '/' + totalChunks + ' • ' + donePct + '%');
      if (progFill) progFill.style.width = donePct + '%';

      if (res && res.done && res.url) return res.url;
    }
    throw new Error('Gagal merakit dokumen PDF di server.');
  }

  /* =========================================================
     EKSPOR LAPORAN EXCEL (.XLSX) DENGAN JUDUL DINAMIS & TANPA KOLOM AKSI
     ========================================================= */
  function eksporKeExcel(modul) {
    var tbl = el('activeModuleTable');
    var wilayahLabel = State.user.role === 'Desa' ? ('Desa_' + State.user.desa) : (State.wilayah === 'ALL' ? 'Semua_15_Desa' : ('Desa_' + State.wilayah));
    var tgl = todayWita();
    var fileName = 'Laporan_' + (modul || State.route) + '_' + wilayahLabel.replace(/\s+/g, '_') + '_' + tgl + '.xlsx';

    if (!tbl) {
      /* Jika dipanggil dari Dashboard, ekspor ringkasan kependudukan 15 desa */
      navigateTo('Kependudukan');
      setTimeout(function () { eksporKeExcel('Kependudukan'); }, 60);
      return;
    }

    var clone = tbl.cloneNode(true);
    /* Hapus kolom Aksi (kolom terakhir pada baris header & isi) */
    $$('tr', clone).forEach(function (tr) {
      var cells = tr.children;
      if (!cells.length) return;
      var last = cells[cells.length - 1];
      if (last && (/aksi/i.test(last.textContent) || last.querySelector('.row-actions') || tr.parentElement.tagName === 'TFOOT')) {
        if (tr.parentElement.tagName !== 'TFOOT' || cells.length > 3) last.remove();
      }
      /* Ubah tombol link PDF menjadi URL/status bersih */
      $$('a', tr).forEach(function (a) { a.textContent = a.href || 'Ada Dokumen PDF'; });
    });

    if (window.XLSX && window.XLSX.utils) {
      var wb = window.XLSX.utils.book_new();
      var wsTable = window.XLSX.utils.table_to_sheet(clone, { raw: true });
      var aoa = window.XLSX.utils.sheet_to_json(wsTable, { header: 1, defval: '' });
      var headerKop = [
        ['PEMERINTAH KABUPATEN BANJAR — KECAMATAN MATARAMAN'],
        ['LAPORAN ' + String(el('pageTitle').textContent || modul).toUpperCase()],
        ['Wilayah: ' + wilayahLabel.replace(/_/g, ' ') + ' | Dicetak: ' + tgl + ' WITA'],
        []
      ];
      var finalWs = window.XLSX.utils.aoa_to_sheet(headerKop.concat(aoa));
      window.XLSX.utils.book_append_sheet(wb, finalWs, String(modul || 'Laporan').slice(0, 31));
      window.XLSX.writeFile(wb, fileName);
      toast('Laporan Excel berhasil diunduh: ' + fileName, 'ok');
    } else {
      /* Fallback HTML-Excel bila CDN SheetJS sedang diblokir offline */
      var blob = new Blob(['\ufeff<html><head><meta charset="UTF-8"></head><body><h3>LAPORAN SI-MATRA — ' + esc(modul) + '</h3>' + clone.outerHTML + '</body></html>'], { type: 'application/vnd.ms-excel' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName.replace(/\.xlsx$/, '.xls');
      a.click();
      toast('Laporan berhasil diunduh ✓', 'ok');
    }
  }

  /* =========================================================
     INISIALISASI EVENT DELEGATION & BOOTSTRAP APLIKASI
     ========================================================= */
  function masukKeShell() {
    if (el('landingView')) el('landingView').hidden = true;
    el('loginView').hidden = true;
    el('appShell').hidden = false;
    var badge = el('connBadge');
    if (API.isDemo()) {
      badge.className = 'pill-badge warn';
      badge.innerHTML = '• SIMULASI DEMO';
    } else {
      badge.className = 'pill-badge ok';
      badge.innerHTML = '<span class="dot-online"></span> ONLINE';
    }

    if (State.boot && State.boot.logoUrl) {
      var img = el('loginLogoImg');
      img.onerror = function () { this.onerror = null; this.src = 'assets/logo-simatra.jpg'; };
      img.src = State.boot.logoUrl;
      img.hidden = false;
      el('loginLogoFallback').hidden = true;
    }

    renderWilayahSelector();
    renderSidebar();
    renderCurrentRoute();
  }

  function initEvents() {
    /* Tema Terang / Gelap */
    el('btnThemeLogin').onclick = toggleTheme;
    el('btnThemeApp').onclick = toggleTheme;

    /* Toggle Lihat/Sembunyikan Kata Sandi */
    el('btnTogglePass').onclick = function () {
      var inp = el('inPassword');
      var show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      $('use', el('icEyePass')).setAttribute('href', show ? '#ic-eye-off' : '#ic-eye');
    };

    /* Quick Demo Chips */
    document.addEventListener('click', function (e) {
      var demoBtn = e.target.closest('[data-demo-user]');
      if (demoBtn) {
        el('inUsername').value = demoBtn.getAttribute('data-demo-user');
        el('inPassword').value = demoBtn.getAttribute('data-demo-pass');
        el('loginForm').requestSubmit();
      }
    });

    /* Submit Login -> 1 Panggilan Turbo2 (_sesudah: auth.boot + modul.bundle) */
    el('loginForm').onsubmit = function (e) {
      e.preventDefault();
      var u = el('inUsername').value.trim();
      var p = el('inPassword').value;
      var errEl = el('loginError');
      errEl.hidden = true;
      if (!u || !p) {
        errEl.textContent = 'Username dan kata sandi wajib diisi.';
        errEl.hidden = false;
        return;
      }

      var btn = el('btnLoginSubmit');
      var lbl = el('loginBtnLabel');
      btn.disabled = true;
      lbl.textContent = 'Memverifikasi & Memuat Data...';

      API.panggil('auth.login', { username: u, password: p }, {
        lengkap: true,
        sesudah: [['auth.boot', {}], ['modul.bundle', {}]]
      }).then(function (res) {
        var loginData = res.data;
        var bootRes = res.sesudah && res.sesudah[0] && res.sesudah[0].ok ? res.sesudah[0].data : null;
        var bundleRes = res.sesudah && res.sesudah[1] && res.sesudah[1].ok ? res.sesudah[1].data : null;
        State.wilayah = loginData.me.role === 'Desa' ? loginData.me.desa : 'ALL';
        State.route = 'dashboard';
        Sesi.simpan(loginData.token, loginData.me, bootRes, bundleRes);
        el('inPassword').value = '';
        masukKeShell();
        if (!bundleRes) segarkanData(false, true);
        toast('Selamat datang, ' + (loginData.me.nama || loginData.me.username) + '!', 'ok');
      }).catch(function (err) {
        errEl.textContent = err.message || 'Gagal masuk ke sistem.';
        errEl.hidden = false;
      }).finally(function () {
        btn.disabled = false;
        lbl.textContent = 'Masuk ke Sistem';
      });
    };

    /* Collapse Sidebar Desktop & Drawer Mobile */
    el('btnCollapseSidebar').onclick = function () {
      el('appShell').classList.toggle('collapsed');
    };
    el('btnMobileMenu').onclick = function () {
      el('sidebar').classList.add('mobile-open');
      el('sidebarBackdrop').hidden = false;
    };
    el('sidebarBackdrop').onclick = function () {
      el('sidebar').classList.remove('mobile-open');
      el('sidebarBackdrop').hidden = true;
    };

    /* Logout */
    el('btnLogout').onclick = function () {
      konfirmasi('Keluar dari SI-MATRA?', 'Sesi aktif Anda di peramban ini akan ditutup dengan aman.', 'Ya, Keluar', 'btn-danger')
        .then(function (ya) { if (ya) Sesi.keluar(); });
    };

    /* Filter Wilayah Global */
    el('selGlobalWilayah').onchange = function (e) {
      State.wilayah = e.target.value;
      renderCurrentRoute();
    };

    /* Sinkronisasi Paksa & Ekspor Cepat */
    el('btnSync').onclick = function () {
      var ic = el('icSync');
      ic.classList.add('spin');
      segarkanData(true, false).finally(function () { ic.classList.remove('spin'); });
    };
    if (el('btnQuickExport')) {
      el('btnQuickExport').onclick = function () {
        eksporKeExcel(State.route === 'dashboard' ? 'Kependudukan' : State.route);
      };
    }

    /* Delegasi Klik Global (0-Latency Menu, CRUD, Tab, Akun, Migrasi) */
    document.addEventListener('click', function (e) {
      var navBtn = e.target.closest('[data-nav]');
      if (navBtn) { navigateTo(navBtn.getAttribute('data-nav')); return; }

      var grpBtn = e.target.closest('[data-toggle-grp]');
      if (grpBtn) {
        var k = grpBtn.getAttribute('data-toggle-grp');
        el('appShell').classList.remove('collapsed');
        State.openGroups[k] = !State.openGroups[k];
        renderSidebar();
        return;
      }

      var jumpEl = e.target.closest('[data-jump]');
      if (jumpEl) {
        var targetMod = jumpEl.getAttribute('data-jump');
        if (targetMod && targetMod !== 'Setup' && targetMod !== '-') navigateTo(targetMod);
        return;
      }

      var addBtn = e.target.closest('[data-add]');
      if (addBtn) { bukaModalCrud(addBtn.getAttribute('data-add'), null); return; }

      var editBtn = e.target.closest('[data-edit]');
      if (editBtn) { bukaModalCrud(editBtn.getAttribute('data-edit'), editBtn.getAttribute('data-id')); return; }

      var delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        var md = delBtn.getAttribute('data-del'), id = delBtn.getAttribute('data-id');
        konfirmasi('Hapus Data Ini?', 'Data dengan ID <b>' + esc(id) + '</b> pada modul <b>' + esc(md) + '</b> akan dihapus permanen.', 'Hapus Permanen', 'btn-danger')
          .then(function (ya) {
            if (!ya) return;
            API.panggil('modul.delete', { modul: md, id: id }, {
              lengkap: true,
              sesudah: [['modul.bundle', {}]]
            }).then(function (res) {
              if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.simpanBundle(res.sesudah[0].data);
              renderCurrentRoute();
              toast('Data berhasil dihapus ✓', 'ok');
            }).catch(function (err) { toast(err.message, 'err'); });
          });
        return;
      }

      var expBtn = e.target.closest('[data-export]');
      if (expBtn) { eksporKeExcel(expBtn.getAttribute('data-export')); return; }

      if (e.target.closest('#btnCopyPrevMonth')) {
        konfirmasi('Salin Saldo Akhir Bulan Lalu?', 'Sistem akan menyalin penduduk akhir bulan lalu sebagai saldo awal periode <b>' + esc(State.periode) + '</b> untuk RT/RW yang belum terisi.', 'Salin Sekarang', 'btn-teal')
          .then(function (ya) {
            if (!ya) return;
            API.panggil('modul.copyPrevMonth', { periode: State.periode, desa: State.wilayah }, {
              lengkap: true,
              sesudah: [['modul.bundle', {}]]
            }).then(function (res) {
              if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.simpanBundle(res.sesudah[0].data);
              renderCurrentRoute();
              toast('Berhasil menyalin ' + (res.data.copied || 0) + ' baris RT/RW ✓', 'ok');
            }).catch(function (err) { toast(err.message, 'err'); });
          });
        return;
      }

      var togUser = e.target.closest('[data-toggle-user]');
      if (togUser) {
        var uid = togUser.getAttribute('data-toggle-user');
        API.panggil('users.toggle', { id: uid }, { lengkap: true, sesudah: [['modul.bundle', {}]] })
          .then(function (res) {
            if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.simpanBundle(res.sesudah[0].data);
            renderCurrentRoute();
            toast('Status akun diperbarui menjadi ' + res.data.status, 'ok');
          }).catch(function (err) { toast(err.message, 'err'); });
        return;
      }

      var rstUser = e.target.closest('[data-reset-user]');
      if (rstUser) {
        var rid = rstUser.getAttribute('data-reset-user');
        konfirmasi('Reset Kata Sandi Operator Desa?', 'Sistem akan menerbitkan kata sandi sementara baru dan mencabut sesi lama akun tersebut.', 'Reset Kata Sandi', 'btn-violet')
          .then(function (ya) {
            if (!ya) return;
            API.panggil('users.resetPass', { id: rid }).then(function (d) {
              infoDialog('Kata Sandi Baru Diterbitkan', 'Catat dan serahkan kredensial ini kepada operator <b>Desa ' + esc(d.desa) + '</b>:<br><br>' +
                'Username: <code>' + esc(d.username) + '</code><br>Kata Sandi Baru: <code style="font-size:16px;font-weight:800">' + esc(d.tempPassword) + '</code>');
            }).catch(function (err) { toast(err.message, 'err'); });
          });
        return;
      }

      if (e.target.closest('#btnAddOperator')) {
        bukaModalCrud('Users', null);
        return;
      }

      if (e.target.closest('#btnMigPreview') || e.target.closest('#btnMigExec')) {
        var isDry = !!e.target.closest('#btnMigPreview');
        var srcVal = (el('inSourceSs') && el('inSourceSs').value.trim()) || (API.isDemo() ? 'DEMO_OLD_SHEET_ID' : '');
        API.panggil(isDry ? 'migrasi.preview' : 'migrasi.execute', { sourceId: srcVal }, {
          lengkap: true,
          sesudah: isDry ? undefined : [['modul.bundle', {}]]
        }).then(function (res) {
          State.migrasiPreview = res.data;
          if (res.sesudah && res.sesudah[0] && res.sesudah[0].ok) Sesi.simpanBundle(res.sesudah[0].data);
          renderCurrentRoute();
          toast(isDry ? 'Pindai Dry-Run selesai ✓' : 'Migrasi & sinkronisasi selesai ✓', 'ok');
        }).catch(function (err) { toast(err.message, 'err'); });
      }
    });

    /* Input Pencarian Cepat & Filter Tanpa Reload */
    document.addEventListener('input', function (e) {
      if (e.target.id === 'fSearchMod') {
        State.search = e.target.value;
        var pos = e.target.selectionStart;
        renderCurrentRoute();
        var sBaru = el('fSearchMod');
        if (sBaru) { sBaru.focus(); try { sBaru.setSelectionRange(pos, pos); } catch (er) {} }
      } else if (e.target.classList && e.target.classList.contains('pop-calc')) {
        hitungPreviewPopModal();
      }
    });

    document.addEventListener('change', function (e) {
      if (e.target.id === 'fPeriodePop') {
        State.periode = e.target.value || currentPeriodeWita();
        renderCurrentRoute();
      } else if (e.target.id === 'fStatusApr') {
        State.statusFilter = e.target.value;
        renderCurrentRoute();
      } else if (e.target.id === 'selModalDesa') {
        perbaruiBannerSkKolektif();
      }
    });

    /* Submit Ubah Kata Sandi */
    document.addEventListener('submit', function (e) {
      if (e.target.id === 'formChangePass') {
        e.preventDefault();
        API.panggil('auth.changePass', {
          oldPassword: el('cpOld').value,
          newPassword: el('cpNew').value
        }).then(function () {
          el('cpOld').value = '';
          el('cpNew').value = '';
          toast('Kata sandi Anda berhasil diperbarui ✓', 'ok');
        }).catch(function (err) { toast(err.message, 'err'); });
      }
    });

    /* Tutup & Submit Modal CRUD Utama */
    var tutupModal = function () { el('modalOverlay').hidden = true; };
    el('btnCloseModal').onclick = tutupModal;
    el('btnCancelModal').onclick = tutupModal;

    el('modalForm').onsubmit = async function (e) {
      e.preventDefault();
      var form = e.target;
      var btn = el('btnSubmitModal');
      var payloadRec = ModalCtx.record ? Object.assign({}, ModalCtx.record) : {};

      Array.prototype.forEach.call(form.elements, function (inp) {
        if (!inp.name) return;
        payloadRec[inp.name] = inp.value;
      });
      if (State.user.role === 'Desa') payloadRec.Desa = State.user.desa;

      btn.disabled = true;
      btn.textContent = 'Menyimpan...';

      try {
        if (ModalCtx.modul === 'Users') {
          var uRes = await API.panggil('users.save', payloadRec, { lengkap: true, sesudah: [['modul.bundle', {}]] });
          if (uRes.sesudah && uRes.sesudah[0] && uRes.sesudah[0].ok) Sesi.simpanBundle(uRes.sesudah[0].data);
          tutupModal();
          renderCurrentRoute();
          infoDialog('Akun Operator Berhasil Dibuat', 'Username: <code>' + esc(uRes.data.username) + '</code><br>Kata Sandi Awal: <code style="font-size:16px;font-weight:800">' + esc(uRes.data.tempPassword) + '</code>');
          return;
        }

        /* Jika ada berkas PDF baru, unggah secara chunked (2 MB per bagian) terlebih dahulu */
        if (ModalCtx.pendingFile) {
          btn.textContent = 'Mengunggah PDF...';
          var urlPdf = await unggahPdfBertahap(ModalCtx.pendingFile, ModalCtx.modul, payloadRec.Desa || 'Kecamatan');
          if (['Prodeskel', 'Evdeskel', 'Inovasi_Desa', 'Kesenian_Budaya', 'Save_Arsip'].indexOf(ModalCtx.modul) > -1) {
            payloadRec.File_PDF_URL = urlPdf;
          } else {
            payloadRec.File_SK_URL = urlPdf;
          }
        }

        /* Simpan baris + baca ulang bundle dalam 1 panggilan tunggal (_sesudah) */
        var svRes = await API.panggil('modul.save', {
          modul: ModalCtx.modul,
          record: payloadRec
        }, {
          lengkap: true,
          sesudah: [['modul.bundle', {}]]
        });

        if (svRes.sesudah && svRes.sesudah[0] && svRes.sesudah[0].ok) {
          Sesi.simpanBundle(svRes.sesudah[0].data);
        }
        tutupModal();
        renderCurrentRoute();
        toast('Data ' + ModalCtx.modul.replace(/_/g, ' ') + ' berhasil disimpan ✓', 'ok');
      } catch (err) {
        toast(err.message || 'Gagal menyimpan data.', 'err');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Simpan Data';
      }
    };
  }

  /* ---------- Bootstrap Saat Halaman Dibuka (F5 Tanpa Menunggu!) ---------- */
  function initApp() {
    updateThemeIcons();
    startWitaClock();
    initEvents();

    if (API.isDemo()) {
      el('demoBadgeLogin').hidden = false;
      el('demoQuickBox').hidden = false;
    } else {
      API.hangatkan();
    }

    if (Sesi.pulihkan()) {
      masukKeShell();
      /* Revalidasi diam di latar belakang (0ms tunggu bagi pengguna) */
      segarkanData(false, true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
