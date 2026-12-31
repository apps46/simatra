/* js/landing.js — Mesin Interaktif & Koreografi Animasi Landing Page SI-MATRA */
(function () {
  'use strict';

  var DESA_15 = [
    'Baru', 'Bawahan Pasar', 'Bawahan Seberang', 'Bawahan Selan', 'Gunung Ulin',
    'Lok Tamu', 'Mangkalawat', 'Mataraman', 'Pasiraman', 'Pematang Danau',
    'Simpang Tiga', 'Sungai Jati', 'Surian', 'Takuti', 'Tanah Abang'
  ];

  /* Koordinat presisi 15 Desa tepat di atas Peta 3D Kecamatan Mataraman (assets/peta-3d-mataraman.png) */
  var MAP_PINS = [
    { desa: 'Pematang Danau', left: '11.5%', top: '26%' },
    { desa: 'Tanah Abang', left: '26.5%', top: '25.5%' },
    { desa: 'Simpang Tiga', left: '42.5%', top: '18%' },
    { desa: 'Lok Tamu', left: '49.5%', top: '24.5%' },
    { desa: 'Pasiraman', left: '19.5%', top: '35.5%' },
    { desa: 'Mataraman', left: '32%', top: '38.5%' },
    { desa: 'Bawahan Seberang', left: '42.5%', top: '40%' },
    { desa: 'Surian', left: '21.5%', top: '47.5%' },
    { desa: 'Bawahan Selan', left: '30%', top: '50%' },
    { desa: 'Bawahan Pasar', left: '38%', top: '48.5%' },
    { desa: 'Takuti', left: '48%', top: '53.5%' },
    { desa: 'Mangkalawat', left: '41%', top: '61%' },
    { desa: 'Baru', left: '42.5%', top: '70.5%' },
    { desa: 'Gunung Ulin', left: '51.5%', top: '72%' },
    { desa: 'Sungai Jati', left: '71%', top: '81%' }
  ];

  var DEFAULT_SEEDS = [1428, 2158, 1686, 1948, 1536, 1396, 1266, 2088, 1496, 1616, 1746, 1356, 1296, 1096, 1466];

  function fmt(n) { return Number(n || 0).toLocaleString('id-ID'); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildBaselineStats() {
    var totL = 0, totP = 0;
    var perDesa = DESA_15.map(function (d, idx) {
      var tot = DEFAULT_SEEDS[idx];
      var l = Math.round(tot * 0.506);
      var p = tot - l;
      totL += l;
      totP += p;
      return { desa: d, l: l, p: p, total: tot, rtTerlapor: 8 + (idx % 5), aparatur: 10 + (idx % 3), bpd: 7, lkd: 36 + (idx * 2), arsip: 6 + (idx % 4) };
    });
    return {
      totalPenduduk: totL + totP,
      totalL: totL,
      totalP: totP,
      jumlahDesa: 15,
      totalRtTerlapor: 148,
      totalAparatur: 165,
      totalBpd: 105,
      totalKetuaRt: 148,
      totalLinmas: 180,
      totalLkd: 642,
      totalArsip: 186,
      totalDokumen: 240,
      mutasi: { periode: new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 7), lahirL: 34, lahirP: 31, matiL: 8, matiP: 7, datangL: 24, datangP: 22, pindahL: 14, pindahP: 12 },
      perDesa: perDesa,
      isBaseline: true
    };
  }

  var LPState = {
    stats: buildBaselineStats(),
    selectedDesa: 'ALL',
    hoverDesa: '',
    rotX: 0,
    rotY: 0,
    suppressPinClick: false,
    viewMode: 'BOTH',
    slideIdx: 0,
    observer: null,
    autoSlideTimer: null
  };

  /* Ambil snapshot terakhir dari localStorage bila pernah tersimpan */
  function loadCachedPublicStats() {
    try {
      var raw = localStorage.getItem('simatra_public_stats_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.perDesa) && parsed.perDesa.length) {
          LPState.stats = parsed;
        }
      }
    } catch (e) {}
  }

  /* Hitung agregat publik dari modul.bundle (dipanggil otomatis saat admin/operator login/sinkron) */
  function saveSnapshotFromBundle(bundle) {
    if (!bundle || !bundle.tables || !bundle.tables.Kependudukan) return;
    var popRows = bundle.tables.Kependudukan || [];
    if (!popRows.length) return;

    var latestPerRt = {};
    popRows.forEach(function (r) {
      var key = r.Desa + '|' + r.RT_RW;
      if (!latestPerRt[key] || String(r.Periode) >= String(latestPerRt[key].Periode)) latestPerRt[key] = r;
    });

    var peta = {};
    DESA_15.forEach(function (d) { peta[d] = { desa: d, l: 0, p: 0, total: 0, rtTerlapor: 0, aparatur: 0, bpd: 0, lkd: 0, arsip: 0 }; });
    var totL = 0, totP = 0;
    Object.keys(latestPerRt).forEach(function (k) {
      var r = latestPerRt[k];
      var l = Number(r.Ini_L || 0), p = Number(r.Ini_P || 0);
      totL += l; totP += p;
      if (peta[r.Desa]) {
        peta[r.Desa].l += l; peta[r.Desa].p += p; peta[r.Desa].total += (l + p); peta[r.Desa].rtTerlapor++;
      }
    });

    /* Jangan timpa ringkasan 15 desa dengan data 1 desa saja jika yang login operator desa tunggal */
    var desaTerisi = DESA_15.filter(function (d) { return peta[d].total > 0; }).length;
    if (desaTerisi < 2 && !LPState.stats.isBaseline) return;

    var curPer = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 7);
    var mutRows = popRows.filter(function (r) { return String(r.Periode) === curPer; });
    if (!mutRows.length) {
      var prs = popRows.map(function (r) { return String(r.Periode); }).sort();
      curPer = prs[prs.length - 1];
      mutRows = popRows.filter(function (r) { return String(r.Periode) === curPer; });
    }
    var mut = { periode: curPer, lahirL: 0, lahirP: 0, matiL: 0, matiP: 0, datangL: 0, datangP: 0, pindahL: 0, pindahP: 0 };
    mutRows.forEach(function (r) {
      mut.lahirL += +r.Lahir_L || 0; mut.lahirP += +r.Lahir_P || 0;
      mut.matiL += +r.Mati_L || 0; mut.matiP += +r.Mati_P || 0;
      mut.datangL += +r.Datang_L || 0; mut.datangP += +r.Datang_P || 0;
      mut.pindahL += +r.Pindah_L || 0; mut.pindahP += +r.Pindah_P || 0;
    });

    var t = bundle.tables;
    var apr = (t.Aparatur || []).filter(function (a) { return String(a.Status || 'Aktif') === 'Aktif'; });
    apr.forEach(function (a) { if (peta[a.Desa]) peta[a.Desa].aparatur++; });

    var bpdRows = (t.Kelembagaan_BPD || []);
    bpdRows.forEach(function (b) { if (peta[b.Desa]) peta[b.Desa].bpd++; });

    var lkdKeys = ['Rukun_Tetangga', 'Linmas', 'PKK', 'Posyandu', 'Bumdes', 'Karang_Taruna', 'Gapoktan'];
    var lkdTot = 0;
    lkdKeys.forEach(function (m) {
      (t[m] || []).forEach(function (x) { lkdTot++; if (peta[x.Desa]) peta[x.Desa].lkd++; });
    });

    var snap = {
      totalPenduduk: totL + totP,
      totalL: totL,
      totalP: totP,
      jumlahDesa: 15,
      totalRtTerlapor: Object.keys(latestPerRt).length,
      totalAparatur: apr.length,
      totalBpd: (t.Kelembagaan_BPD || []).length,
      totalKetuaRt: (t.Rukun_Tetangga || []).length,
      totalLinmas: (t.Linmas || []).length,
      totalLkd: lkdTot,
      totalArsip: (t.Save_Arsip || []).length,
      totalDokumen: (t.Prodeskel || []).length + (t.Evdeskel || []).length + (t.Inovasi_Desa || []).length + (t.Kesenian_Budaya || []).length,
      mutasi: mut,
      perDesa: DESA_15.map(function (d) { return peta[d]; }),
      isBaseline: false
    };

    LPState.stats = snap;
    try { localStorage.setItem('simatra_public_stats_v1', JSON.stringify(snap)); } catch (e) {}
    refreshDynamicSections();
  }

  /* Tarik statistik publik live dari GAS REST API bila endpoint public.landing tersedia */
  function fetchLivePublicStats() {
    var url = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) ? String(window.APP_CONFIG.GAS_URL).trim() : '';
    if (!url || url.indexOf('https://script.google.com/macros/s/') !== 0) return;

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'public.landing', token: '', payload: {} }),
      redirect: 'follow'
    }).then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && res.data && typeof res.data.totalPenduduk === 'number') {
          /* Jika spreadsheet baru dibuat & masih 0 baris kependudukan, tetap tampilkan data nyata begitu ada isinya */
          if (res.data.totalPenduduk > 0 || res.data.totalAparatur > 0 || res.data.totalArsip > 0) {
            LPState.stats = res.data;
            try { localStorage.setItem('simatra_public_stats_v1', JSON.stringify(res.data)); } catch (e) {}
            refreshDynamicSections();
            animateCounters();
          }
        }
      }).catch(function () {});
  }

  /* ---------- Animasi Angka Roll-Up (EaseOutQuart) ---------- */
  function animateValue(elNode, target) {
    if (!elNode) return;
    var end = Number(target || 0);
    var dur = 1350;
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 4);
      elNode.textContent = fmt(Math.round(end * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function animateCounters() {
    var s = LPState.stats;
    animateValue(document.getElementById('lpCntPop'), s.totalPenduduk);
    animateValue(document.getElementById('lpCntDesa'), s.jumlahDesa || 15);
    animateValue(document.getElementById('lpCntAparat'), s.totalAparatur || 0);
    animateValue(document.getElementById('lpCntBpd'), s.totalBpd || 0);
    animateValue(document.getElementById('lpCntLkd'), s.totalLkd || 0);
    animateValue(document.getElementById('lpCntArsip'), (s.totalArsip || 0) + (s.totalDokumen || 0));
  }

  /* ---------- Render Peta 3D Luas (Diam Default, Tanpa Kilauan, Interaktif Putar 360° Saat Disentuh) ---------- */
  function normDeg(deg) {
    var d = Math.round(deg) % 360;
    if (d < 0) d += 360;
    return d;
  }

  function applyMap3dRotation() {
    var tilt = document.getElementById('lpMap3dTilt');
    if (tilt) {
      tilt.style.transform = 'rotateX(' + LPState.rotX.toFixed(2) + 'deg) rotateY(' + LPState.rotY.toFixed(2) + 'deg)';
    }
    var angEl = document.getElementById('lpMapAngleInfo');
    if (angEl) {
      angEl.textContent = normDeg(LPState.rotY) + '°';
    }
  }

  function updateMapHudInfo() {
    var s = LPState.stats;
    var activeDesa = (LPState.selectedDesa && LPState.selectedDesa !== 'ALL') ? LPState.selectedDesa : LPState.hoverDesa;
    var hudTxt = document.getElementById('lpMapHudText');
    var hudSub = document.getElementById('lpMapHudSub');
    if (!hudTxt || !hudSub) return;

    if (activeDesa) {
      var byName = {};
      (s.perDesa || []).forEach(function (d) { byName[d.desa] = d; });
      var dObj = byName[activeDesa] || { total: 0, l: 0, p: 0 };
      hudTxt.textContent = 'Desa ' + activeDesa + ' • ' + fmt(dObj.total) + ' Jiwa';
      hudSub.textContent = 'Laki-laki: ' + fmt(dObj.l) + ' | Perempuan: ' + fmt(dObj.p);
    } else {
      hudTxt.textContent = 'Kecamatan Mataraman (15 Desa) • ' + fmt(s.totalPenduduk) + ' Jiwa';
      hudSub.textContent = 'Laki-laki: ' + fmt(s.totalL) + ' | Perempuan: ' + fmt(s.totalP);
    }
  }

  function renderMapPins() {
    var wrap = document.getElementById('lpMapStage');
    if (!wrap) return;
    var byName = {};
    (LPState.stats.perDesa || []).forEach(function (d) { byName[d.desa] = d; });
    var selDesa = (LPState.selectedDesa && LPState.selectedDesa !== 'ALL') ? LPState.selectedDesa : '';

    var beaconsHtml = MAP_PINS.map(function (pin) {
      var dObj = byName[pin.desa] || { total: 0 };
      var isSpot = selDesa === pin.desa ? ' is-spot' : '';
      return '<button type="button" class="lp-beacon' + isSpot + '" style="left:' + pin.left + ';top:' + pin.top + '" data-pin-desa="' + esc(pin.desa) + '" aria-label="Pilih Desa ' + esc(pin.desa) + '">' +
        '<span class="lp-beacon-tag">' + esc(pin.desa) + ' • ' + fmt(dObj.total) + '</span>' +
        '<span class="lp-beacon-core"></span>' +
      '</button>';
    }).join('');

    wrap.innerHTML =
      '<div class="lp-map3d-toolbar">' +
        '<div class="lp-map3d-hint">' +
          '<span>✋ Sentuh &amp; Geser Putar 360°</span>' +
          '<span style="opacity:.5">|</span>' +
          '<span class="tabular" id="lpMapAngleInfo">' + normDeg(LPState.rotY) + '°</span>' +
        '</div>' +
        '<div class="lp-map3d-controls">' +
          '<button type="button" class="lp-map-ctrl-btn" data-map-rot="-45" title="Putar Kiri 45 Derajat">⟲ -45°</button>' +
          '<button type="button" class="lp-map-ctrl-btn" data-map-rot="45" title="Putar Kanan 45 Derajat">⟳ +45°</button>' +
          '<button type="button" class="lp-map-ctrl-btn" data-map-reset="1" title="Kembalikan Posisi Peta Semula">↺ Reset</button>' +
        '</div>' +
      '</div>' +
      '<div class="lp-map3d-shadow" aria-hidden="true"></div>' +
      '<div class="lp-map3d-OrbitWrap">' +
        '<div class="lp-map3d-tilt" id="lpMap3dTilt">' +
          '<img src="assets/peta-3d-mataraman.png?v=2.5.0" alt="Peta 3D Wilayah 15 Desa Kecamatan Mataraman" class="lp-map3d-img" width="820" height="656" draggable="false">' +
          beaconsHtml +
        '</div>' +
      '</div>' +
      '<div class="lp-map3d-hud">' +
        '<div class="lp-hud-left">' +
          '<span class="lp-hud-live">PETA 3D 360°</span>' +
          '<span class="lp-hud-text tabular" id="lpMapHudText"></span>' +
        '</div>' +
        '<span class="lp-hud-sub tabular" id="lpMapHudSub"></span>' +
      '</div>';

    applyMap3dRotation();
    updateMapHudInfo();
  }

  function renderPopulationDetail() {
    var s = LPState.stats;
    var sel = LPState.selectedDesa;
    var mut = s.mutasi || { periode: '-', lahirL: 0, lahirP: 0, matiL: 0, matiP: 0, datangL: 0, datangP: 0, pindahL: 0, pindahP: 0 };

    var targetTot = s.totalPenduduk, targetL = s.totalL, targetP = s.totalP;
    var targetRt = s.totalRtTerlapor || 0;
    var targetApr = s.totalAparatur || 0;
    var targetBpd = s.totalBpd || 0;
    var targetLkd = s.totalLkd || 0;
    var labelCakupan = 'Akumulasi Seluruh 15 Desa Kecamatan Mataraman';

    if (sel && sel !== 'ALL') {
      var found = (s.perDesa || []).filter(function (x) { return x.desa === sel; })[0];
      if (found) {
        targetTot = found.total;
        targetL = found.l;
        targetP = found.p;
        targetRt = found.rtTerlapor || 0;
        targetApr = found.aparatur || 0;
        targetBpd = (found.bpd != null) ? found.bpd : Math.round((s.totalBpd || 0) / 15);
        targetLkd = found.lkd || 0;
        labelCakupan = 'Profil Demografi & Kelembagaan Desa ' + sel;
      }
    }

    var pctL = targetTot > 0 ? ((targetL / targetTot) * 100).toFixed(1) : '50.0';
    var pctP = targetTot > 0 ? ((targetP / targetTot) * 100).toFixed(1) : '50.0';

    var titleEl = document.getElementById('lpPopScopeTitle');
    if (titleEl) titleEl.textContent = labelCakupan;

    var cardsEl = document.getElementById('lpDemogCards');
    if (cardsEl) {
      var showCards = (LPState.viewMode !== 'TABLE_ONLY');
      cardsEl.hidden = !showCards;
      cardsEl.innerHTML =
        '<div class="lp-demog-cards-3">' +
          '<div class="lp-demog-card"><div class="k">Total Penduduk</div><div class="v tabular" style="color:var(--lp-blue)">' + fmt(targetTot) + '</div><div class="s">Jiwa Terdata Aktif</div></div>' +
          '<div class="lp-demog-card"><div class="k">Laki-Laki (L)</div><div class="v tabular">' + fmt(targetL) + '</div><div class="s">' + pctL + '% dari populasi</div></div>' +
          '<div class="lp-demog-card"><div class="k">Perempuan (P)</div><div class="v tabular">' + fmt(targetP) + '</div><div class="s">' + pctP + '% dari populasi</div></div>' +
        '</div>' +
        '<div class="lp-demog-cards-3">' +
          '<div class="lp-demog-card"><div class="k">Jumlah Aparat</div><div class="v tabular" style="color:#0284C7">' + fmt(targetApr) + '</div><div class="s">Aparatur Pemerintah Desa</div></div>' +
          '<div class="lp-demog-card"><div class="k">Jumlah BPD</div><div class="v tabular" style="color:#7C3AED">' + fmt(targetBpd) + '</div><div class="s">Anggota Kelembagaan BPD</div></div>' +
          '<div class="lp-demog-card"><div class="k">Jumlah Pengurus LKD</div><div class="v tabular" style="color:#0D9488">' + fmt(targetLkd) + '</div><div class="s">7 Lembaga LKD • ' + fmt(targetRt) + ' RT/RW</div></div>' +
        '</div>' +
        (sel === 'ALL'
          ? '<div class="lp-demog-cards">' +
              '<div class="lp-demog-card"><div class="k">Kelahiran (' + esc(mut.periode) + ')</div><div class="v tabular" style="color:#16A34A">+' + fmt(mut.lahirL + mut.lahirP) + '</div><div class="s">L: ' + fmt(mut.lahirL) + ' • P: ' + fmt(mut.lahirP) + '</div></div>' +
              '<div class="lp-demog-card"><div class="k">Pendatang (' + esc(mut.periode) + ')</div><div class="v tabular" style="color:#0284C7">+' + fmt(mut.datangL + mut.datangP) + '</div><div class="s">L: ' + fmt(mut.datangL) + ' • P: ' + fmt(mut.datangP) + '</div></div>' +
              '<div class="lp-demog-card"><div class="k">Pindah (' + esc(mut.periode) + ')</div><div class="v tabular" style="color:#D97706">-' + fmt(mut.pindahL + mut.pindahP) + '</div><div class="s">L: ' + fmt(mut.pindahL) + ' • P: ' + fmt(mut.pindahP) + '</div></div>' +
              '<div class="lp-demog-card"><div class="k">Meninggal (' + esc(mut.periode) + ')</div><div class="v tabular" style="color:#DC2626">-' + fmt(mut.matiL + mut.matiP) + '</div><div class="s">L: ' + fmt(mut.matiL) + ' • P: ' + fmt(mut.matiP) + '</div></div>' +
            '</div>'
          : '');
    }

    /* Tabel Kependudukan 15 Desa (Tanpa Kolom Aparatur & LKD serta Tanpa Proporsi Wilayah) */
    var tblBody = document.getElementById('lpDesaTableBody');
    var tblFoot = document.getElementById('lpDesaTableFoot');
    if (tblBody && tblFoot) {
      tblBody.innerHTML = (s.perDesa || []).map(function (d, i) {
        var hl = sel === d.desa ? ' class="hl"' : '';
        return '<tr' + hl + '>' +
          '<td class="tabular">' + (i + 1) + '</td>' +
          '<td><b>Desa ' + esc(d.desa) + '</b></td>' +
          '<td class="num tabular">' + fmt(d.l) + '</td>' +
          '<td class="num tabular">' + fmt(d.p) + '</td>' +
          '<td class="num tabular"><b>' + fmt(d.total) + '</b></td>' +
        '</tr>';
      }).join('');

      tblFoot.innerHTML = '<tr>' +
        '<td colspan="2">TOTAL KECAMATAN MATARAMAN (15 DESA)</td>' +
        '<td class="num tabular">' + fmt(s.totalL) + '</td>' +
        '<td class="num tabular">' + fmt(s.totalP) + '</td>' +
        '<td class="num tabular">' + fmt(s.totalPenduduk) + ' Jiwa</td>' +
      '</tr>';
    }

    /* Update layar HP mini di Hero */
    var phPop = document.getElementById('lpPhonePop');
    var phMut = document.getElementById('lpPhoneMut');
    if (phPop) phPop.textContent = fmt(s.totalPenduduk);
    if (phMut) phMut.textContent = '+' + fmt((mut.lahirL + mut.lahirP + mut.datangL + mut.datangP));
  }

  function renderVillageSlider() {
    var track = document.getElementById('lpSliderTrack');
    if (!track) return;
    var list = LPState.stats.perDesa || [];
    track.innerHTML = list.map(function (d) {
      var initials = d.desa.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 3).toUpperCase();
      return '<article class="lp-desa-card">' +
        '<div>' +
          '<div class="lp-quote-mark">“</div>' +
          '<div class="lp-desa-card-body">' +
            'Wilayah <b>Desa ' + esc(d.desa) + '</b> terintegrasi aktif di SI-MATRA dengan total populasi <b>' + fmt(d.total) + ' jiwa</b> ' +
            '(Laki-laki: <b>' + fmt(d.l) + '</b> • Perempuan: <b>' + fmt(d.p) + '</b>) serta dukungan kelembagaan pemdes &amp; LKD terdata.' +
          '</div>' +
        '</div>' +
        '<div class="lp-desa-card-foot">' +
          '<div class="lp-desa-avatar">' + esc(initials) + '</div>' +
          '<div>' +
            '<div style="font-weight:800;font-size:14px">Pemerintah Desa ' + esc(d.desa) + '</div>' +
            '<div style="font-size:12px;color:var(--lp-muted)">Kecamatan Mataraman • Kab. Banjar</div>' +
            '<div class="lp-stars" aria-label="Terintegrasi Penuh">★★★★★</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    updateSliderTransform();
  }

  function visibleCardsCount() {
    if (window.innerWidth <= 640) return 1;
    if (window.innerWidth <= 1040) return 2;
    return 3;
  }

  function updateSliderTransform() {
    var track = document.getElementById('lpSliderTrack');
    if (!track || !track.children.length) return;
    var vis = visibleCardsCount();
    var maxIdx = Math.max(0, track.children.length - vis);
    if (LPState.slideIdx > maxIdx) LPState.slideIdx = 0;
    if (LPState.slideIdx < 0) LPState.slideIdx = maxIdx;
    var firstCard = track.children[0];
    var stepPx = firstCard.getBoundingClientRect().width + 22;
    track.style.transform = 'translate3d(' + (-LPState.slideIdx * stepPx) + 'px, 0, 0)';
  }

  function refreshDynamicSections() {
    renderMapPins();
    renderPopulationDetail();
    renderVillageSlider();
  }

  /* ---------- IntersectionObserver untuk Animasi Scroll Halus ---------- */
  function setupScrollAnimations() {
    var items = Array.prototype.slice.call(document.querySelectorAll('#landingView [data-lp]'));
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      animateCounters();
      return;
    }

    var counterDone = false;
    LPState.observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var node = entry.target;
        var delay = Number(node.getAttribute('data-delay') || 0);
        if (delay > 0) node.style.transitionDelay = delay + 'ms';
        node.classList.add('is-in');
        if (node.id === 'lpStatsBand' && !counterDone) {
          counterDone = true;
          animateCounters();
        }
        LPState.observer.unobserve(node);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });

    items.forEach(function (node) { LPState.observer.observe(node); });
  }

  /* ---------- Navigasi Antara Landing Page <-> Halaman Login ---------- */
  function openLoginPortal() {
    var lp = document.getElementById('landingView');
    var lg = document.getElementById('loginView');
    if (lp) lp.hidden = true;
    if (lg) lg.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(function () {
      var u = document.getElementById('inUsername');
      if (u) u.focus();
    }, 80);
  }

  function openLandingPage() {
    var lp = document.getElementById('landingView');
    var lg = document.getElementById('loginView');
    var sh = document.getElementById('appShell');
    if (sh && !sh.hidden) return;
    if (lg) lg.hidden = true;
    if (lp) lp.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initLandingEvents() {
    /* Isi dropdown pilih desa */
    var selDesa = document.getElementById('lpSelDesa');
    if (selDesa) {
      selDesa.innerHTML = '<option value="ALL">Semua 15 Desa</option>' +
        DESA_15.map(function (d) { return '<option value="' + esc(d) + '">Desa ' + esc(d) + '</option>'; }).join('');
      selDesa.onchange = function () {
        LPState.selectedDesa = selDesa.value;
        renderMapPins();
        renderPopulationDetail();
      };
    }

    var selMode = document.getElementById('lpSelMode');
    if (selMode) {
      selMode.onchange = function () {
        LPState.viewMode = selMode.value;
        renderPopulationDetail();
      };
    }

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-open-login]')) {
        e.preventDefault();
        openLoginPortal();
        return;
      }
      if (e.target.closest('#btnBackToLanding')) {
        e.preventDefault();
        openLandingPage();
        return;
      }
      var rotBtn = e.target.closest('[data-map-rot]');
      if (rotBtn) {
        e.preventDefault();
        LPState.rotY += Number(rotBtn.getAttribute('data-map-rot') || 0);
        applyMap3dRotation();
        return;
      }
      if (e.target.closest('[data-map-reset]')) {
        e.preventDefault();
        LPState.rotX = 0;
        LPState.rotY = 0;
        applyMap3dRotation();
        return;
      }
      var pinBtn = e.target.closest('[data-pin-desa]');
      if (pinBtn) {
        if (LPState.suppressPinClick) {
          LPState.suppressPinClick = false;
          return;
        }
        var dName = pinBtn.getAttribute('data-pin-desa');
        LPState.selectedDesa = (LPState.selectedDesa === dName) ? 'ALL' : dName;
        if (selDesa) selDesa.value = LPState.selectedDesa;
        renderMapPins();
        renderPopulationDetail();
        var box = document.getElementById('lpPopDetailBox');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      if (e.target.closest('#lpBtnPrevSlide')) {
        LPState.slideIdx--;
        updateSliderTransform();
        return;
      }
      if (e.target.closest('#lpBtnNextSlide')) {
        LPState.slideIdx++;
        updateSliderTransform();
        return;
      }
      var faqBtn = e.target.closest('.lp-faq-q');
      if (faqBtn) {
        var item = faqBtn.closest('.lp-faq-item');
        if (item) item.classList.toggle('open');
      }
    });

    var goBtn = document.getElementById('lpBtnInspectPop');
    if (goBtn) {
      goBtn.onclick = function () {
        var box = document.getElementById('lpPopDetailBox');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }

    var quickForm = document.getElementById('lpQuickDesaForm');
    if (quickForm) {
      quickForm.onsubmit = function (e) {
        e.preventDefault();
        var q = String((document.getElementById('lpQuickDesaInput').value || '')).trim().toLowerCase();
        var hit = DESA_15.filter(function (d) { return d.toLowerCase().indexOf(q) > -1; })[0];
        LPState.selectedDesa = hit || 'ALL';
        if (selDesa) selDesa.value = LPState.selectedDesa;
        renderMapPins();
        renderPopulationDetail();
        var sec = document.getElementById('lpDataPenduduk');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }

    /* Tombol tema di navbar landing memakai fungsi toggleTheme yang sama */
    var btnThemeLp = document.getElementById('btnThemeLanding');
    if (btnThemeLp) {
      btnThemeLp.onclick = function () {
        var btnLoginTheme = document.getElementById('btnThemeLogin');
        if (btnLoginTheme) btnLoginTheme.click();
      };
    }

    window.addEventListener('resize', updateSliderTransform);

    /* Interaksi Sentuh & Geser (Touch / Mouse Drag) 360° Penuh pada Peta 3D (Diam bila tidak disentuh) */
    var mapStage = document.getElementById('lpMapStage');
    if (mapStage) {
      var dragActive = false;
      var activePointerId = null;
      var lastX = 0, lastY = 0, movedDist = 0;

      mapStage.addEventListener('pointerdown', function (ev) {
        if (ev.target.closest('.lp-map3d-controls')) return;
        dragActive = true;
        activePointerId = ev.pointerId;
        lastX = ev.clientX;
        lastY = ev.clientY;
        movedDist = 0;
        LPState.suppressPinClick = false;
      });

      mapStage.addEventListener('pointermove', function (ev) {
        if (!dragActive || ev.pointerId !== activePointerId) {
          var hovPin = ev.target.closest('[data-pin-desa]');
          var hName = hovPin ? hovPin.getAttribute('data-pin-desa') : '';
          if (hName !== LPState.hoverDesa) {
            LPState.hoverDesa = hName;
            updateMapHudInfo();
          }
          return;
        }
        var dx = ev.clientX - lastX;
        var dy = ev.clientY - lastY;
        lastX = ev.clientX;
        lastY = ev.clientY;
        movedDist += Math.abs(dx) + Math.abs(dy);

        if (movedDist > 6) {
          if (!mapStage.classList.contains('is-dragging')) {
            mapStage.classList.add('is-dragging');
            try { mapStage.setPointerCapture(ev.pointerId); } catch (err) {}
          }
          LPState.suppressPinClick = true;
          LPState.rotY += dx * 0.65;
          LPState.rotX -= dy * 0.55;
          applyMap3dRotation();
        }
      });

      var endDrag = function (ev) {
        if (!dragActive) return;
        if (activePointerId !== null && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
        dragActive = false;
        activePointerId = null;
        mapStage.classList.remove('is-dragging');
        setTimeout(function () { LPState.suppressPinClick = false; }, 60);
      };

      mapStage.addEventListener('pointerup', endDrag);
      mapStage.addEventListener('pointercancel', endDrag);
      mapStage.addEventListener('mouseleave', function () {
        if (LPState.hoverDesa) {
          LPState.hoverDesa = '';
          updateMapHudInfo();
        }
      });
    }

    /* Scroll-Spy Indikator Menu Header Aktif Saat Menggulir */
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.lp-nav-links a[href^="#"]'));
    window.addEventListener('scroll', function () {
      var lp = document.getElementById('landingView');
      if (!lp || lp.hidden || !navLinks.length) return;
      var y = window.scrollY + 130;
      var activeHref = '#lpBeranda';
      navLinks.forEach(function (a) {
        var id = a.getAttribute('href').slice(1);
        var sec = document.getElementById(id);
        if (sec && sec.offsetTop <= y) activeHref = '#' + id;
      });
      navLinks.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('href') === activeHref);
      });
    }, { passive: true });

    /* Auto-slide halus tiap 5,5 detik (berhenti saat kursor di atas slider) */
    var vp = document.getElementById('lpSliderViewport');
    LPState.autoSlideTimer = setInterval(function () {
      if (vp && vp.matches(':hover')) return;
      var lp = document.getElementById('landingView');
      if (lp && !lp.hidden) {
        LPState.slideIdx++;
        updateSliderTransform();
      }
    }, 5500);
  }

  function initLanding() {
    loadCachedPublicStats();
    refreshDynamicSections();
    initLandingEvents();
    setupScrollAnimations();
    fetchLivePublicStats();
  }

  window.SIMATRA_LANDING = {
    openLanding: openLandingPage,
    openLogin: openLoginPortal,
    syncFromBundle: saveSnapshotFromBundle
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLanding);
  } else {
    initLanding();
  }
})();
