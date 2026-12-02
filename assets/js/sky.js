/**
 * sky.js — พื้นหลังท้องฟ้าจำลอง: มองจากจังหวัดชลบุรี หันไปทิศตะวันออกเฉียงเหนือ
 * ----------------------------------------------------------------------------
 * - ตำแหน่งดาวคำนวณจากเวลาจริง: เวลาดาราคติท้องถิ่น (LST) + แปลงพิกัด RA/Dec → มุมเงย/มุมทิศ
 * - ทรงกลมฟ้าหมุนตามเวลา เลือกความเร็วได้ 3 แบบ: เวลาจริง / ×60 (1 วินาที = 1 นาที) / ×600 (1 วินาที = 10 นาที)
 * - ฉายภาพแบบ stereographic เหมือนมองท้องฟ้าจริง · ดาวใกล้ขอบฟ้าจางลง · มีขอบฟ้าและป้ายทิศ
 * - เลื่อนเมาส์ / แตะแล้วลาก → เส้นแสงเชื่อมดาวรอบ ๆ
 * - นาฬิกาท้องฟ้าจำลองแบบเล็ก มุมซ้ายล่าง (แตะเพื่อเปลี่ยนความเร็ว) ซ่อนเองในหน้าทำใบงาน
 * - หยุดวาดเมื่อสลับแท็บ · มือถือวาด 30 ภาพ/วินาที เพื่อประหยัดแบตเตอรี่
 * ปรับผู้สังเกต/ทิศที่มองได้ที่ OBS และ VIEW ด้านล่าง
 * ----------------------------------------------------------------------------
 */
(function () {
  'use strict';

  /* ======================= ตั้งค่า ======================= */
  var OBS = { lat: 13.36, lon: 100.98, name: 'ชลบุรี' };            // จ.ชลบุรี
  var VIEW = { az: 45, alt: 28, fov: 120, cy: 0.5 };                // หันทิศตะวันออกเฉียงเหนือ
  var VIEW_MOBILE = { alt: 60, fov: 90, cy: 0.35 };                 // จอแนวตั้งเงยกล้องขึ้นอีกนิด
  var SPEEDS = [
    { k: 1, label: 'เวลาจริง', hint: 'หมุนตามเวลาจริง' },
    { k: 60, label: '×60', hint: '1 วินาที = 1 นาที' },
    { k: 600, label: '×600', hint: '1 วินาที = 10 นาที' }
  ];

  /* ======================= กลุ่มดาว (J2000: RA ชั่วโมง, Dec องศา, โชติมาตร, สี) ======================= */
  var C = [
    { th: 'หมีใหญ่', s: [[11.062, 61.75, 1.8, '#FFD9A0'], [11.031, 56.38, 2.4, '#F0F4FF'], [11.897, 53.69, 2.4, '#F0F4FF'], [12.257, 57.03, 3.3, '#F0F4FF'], [12.900, 55.96, 1.8, '#F0F4FF'], [13.399, 54.93, 2.3, '#F0F4FF'], [13.792, 49.31, 1.9, '#D6E4FF']], l: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]] },
    { th: 'หมีเล็ก', s: [[2.530, 89.26, 2.0, '#FFF4D6'], [17.537, 86.59, 4.4, '#F0F4FF'], [16.766, 82.04, 4.2, '#FFE0B0'], [15.734, 77.79, 4.3, '#F0F4FF'], [14.845, 74.16, 2.1, '#FFC98A'], [15.345, 71.83, 3.0, '#F0F4FF'], [16.292, 75.76, 4.9, '#F0F4FF']], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { th: 'แคสซิโอเปีย', s: [[0.153, 59.15, 2.3, '#FFF6E0'], [0.675, 56.54, 2.2, '#FFC98A'], [0.945, 60.72, 2.2, '#D6E4FF'], [1.430, 60.24, 2.7, '#F0F4FF'], [1.907, 63.67, 3.4, '#D6E4FF']], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { th: 'เพอร์ซิอุส', s: [[3.080, 53.51, 2.9, '#FFE8B0'], [3.405, 49.86, 1.8, '#FFF4D6'], [3.715, 47.79, 3.0, '#D6E4FF'], [3.964, 40.01, 2.9, '#CFE0FF'], [3.902, 31.88, 2.9, '#CFE0FF'], [3.136, 40.96, 2.1, '#CFE0FF']], l: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5]] },
    { th: 'สารถี', s: [[5.278, 46.00, 0.1, '#FFEFA0'], [5.992, 44.95, 1.9, '#F0F4FF'], [5.995, 37.21, 2.6, '#F0F4FF'], [5.438, 28.61, 1.7, '#CFE0FF'], [4.950, 33.17, 2.7, '#FFC98A'], [5.032, 43.82, 3.0, '#FFF4D6']], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5]] },
    { th: 'วัว', s: [[4.599, 16.51, 0.9, '#FF9A5A'], [4.330, 15.63, 3.7, '#FFE0B0'], [4.382, 17.54, 3.8, '#FFE0B0'], [4.477, 19.18, 3.5, '#FFE0B0'], [5.627, 21.14, 3.0, '#CFE0FF'], [4.011, 12.49, 3.4, '#CFE0FF'], [5.438, 28.61, 1.7, '#CFE0FF'], [3.791, 24.11, 2.9, '#BFD8FF']], l: [[5, 1], [1, 0], [0, 4], [1, 2], [2, 3], [3, 6]] },
    { th: 'คนคู่', s: [[7.577, 31.89, 1.6, '#F0F4FF'], [7.755, 28.03, 1.1, '#FFC98A'], [6.629, 16.40, 1.9, '#F0F4FF'], [6.732, 25.13, 3.0, '#FFE0B0'], [6.383, 22.51, 2.9, '#FFC98A'], [7.335, 21.98, 3.5, '#FFF4D6']], l: [[0, 3], [3, 4], [1, 5], [5, 2], [0, 1]] },
    { th: 'หมาเล็ก', s: [[7.655, 5.22, 0.4, '#FFF8E7'], [7.453, 8.29, 2.9, '#CFE0FF']], l: [[0, 1]] },
    { th: 'นายพราน', s: [[5.919, 7.41, 0.5, '#FFB070'], [5.419, 6.35, 1.6, '#CFE0FF'], [5.585, 9.93, 3.4, '#D6E4FF'], [5.533, -0.30, 2.2, '#D8E6FF'], [5.604, -1.20, 1.7, '#D8E6FF'], [5.679, -1.94, 1.8, '#D8E6FF'], [5.796, -9.67, 2.1, '#D0DEFF'], [5.242, -8.20, 0.1, '#BCD4FF']], l: [[2, 0], [2, 1], [0, 1], [0, 5], [1, 3], [3, 4], [4, 5], [5, 6], [3, 7]] },
    { th: 'สิงโต', s: [[10.139, 11.97, 1.4, '#CFE0FF'], [10.122, 16.76, 3.5, '#F4F6FF'], [10.333, 19.84, 2.1, '#FFC98A'], [10.278, 23.42, 3.4, '#F4F6FF'], [9.879, 26.01, 3.9, '#FFD9A0'], [9.764, 23.77, 3.0, '#FFE8B0'], [11.235, 20.52, 2.6, '#F4F6FF'], [11.237, 15.43, 3.3, '#F4F6FF'], [11.818, 14.57, 2.1, '#F4F6FF']], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [7, 0], [6, 7]] },
    { th: 'คนเลี้ยงสัตว์', s: [[14.261, 19.18, 0.0, '#FFB870'], [14.750, 27.07, 2.4, '#FFD9A0'], [15.258, 33.31, 3.5, '#FFE8B0'], [15.032, 40.39, 3.5, '#FFE8B0'], [14.535, 38.31, 3.0, '#F4F6FF'], [14.530, 30.37, 3.6, '#FFD9A0'], [13.911, 18.40, 2.7, '#FFF4D6']], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6]] },
    { th: 'พิณ', s: [[18.616, 38.78, 0.0, '#E6F0FF'], [18.746, 37.61, 4.3, '#F4F6FF'], [18.908, 36.90, 4.3, '#FFC98A'], [18.982, 32.69, 3.3, '#CFE0FF'], [18.835, 33.36, 3.5, '#CFE0FF']], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
    { th: 'หงส์', s: [[20.690, 45.28, 1.3, '#F4F6FF'], [20.370, 40.26, 2.2, '#FFF4D6'], [19.938, 35.08, 3.9, '#FFD9A0'], [19.512, 27.96, 3.1, '#FFC98A'], [19.750, 45.13, 2.9, '#CFE0FF'], [20.770, 33.97, 2.5, '#FFD9A0']], l: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
    { th: 'แมงป่อง', s: [[16.091, -19.81, 2.6, '#CFE0FF'], [16.006, -22.62, 2.3, '#CFE0FF'], [15.981, -26.11, 2.9, '#CFE0FF'], [16.490, -26.43, 1.1, '#FF7A55'], [16.598, -28.22, 2.8, '#CFE0FF'], [16.836, -34.29, 2.3, '#FFC98A'], [16.864, -38.05, 3.0, '#CFE0FF'], [17.203, -43.24, 3.3, '#F4F6FF'], [17.622, -43.00, 1.9, '#FFF0C8'], [17.708, -39.03, 2.4, '#CFE0FF'], [17.560, -37.10, 1.6, '#CFE0FF']], l: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]] },
    { th: 'กางเขนใต้', s: [[12.443, -63.10, 0.8, '#BCD4FF'], [12.519, -57.11, 1.6, '#FF9A6A'], [12.795, -59.69, 1.3, '#BCD4FF'], [12.252, -58.75, 2.8, '#CFE0FF']], l: [[0, 1], [2, 3]] }
  ];

  /* ======================= ดาราศาสตร์ ======================= */
  var D2R = Math.PI / 180;
  var sinLat = Math.sin(OBS.lat * D2R), cosLat = Math.cos(OBS.lat * D2R);

  /** เวลาดาราคติท้องถิ่น (ชั่วโมง) */
  function lstHours(ms) {
    var d = ms / 86400000 + 2440587.5 - 2451545.0;
    var g = 18.697374558 + 24.06570982441908 * d + OBS.lon / 15;
    return ((g % 24) + 24) % 24;
  }
  /** RA/Dec → เวกเตอร์ขอบฟ้า [x=ตะวันออก, y=เหนือ, z=ขึ้น, มุมเงย°] */
  function horiz(raH, decD, lst) {
    var H = (lst - raH) * 15 * D2R, dec = decD * D2R;
    var sd = Math.sin(dec), cd = Math.cos(dec), cH = Math.cos(H);
    var z = sd * sinLat + cd * cosLat * cH;               // sin(มุมเงย)
    var x = -cd * Math.sin(H);                            // ตะวันออก
    var y = sd * cosLat - cd * sinLat * cH;               // เหนือ
    return [x, y, z, Math.asin(Math.max(-1, Math.min(1, z))) / D2R];
  }
  function vec(azD, altD) { var a = azD * D2R, h = altD * D2R; return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  /* ======================= สถานะ ======================= */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv, ctx, W, H, K, F, R, U, CY, mobile, field = [], minFrame = 0, lastDraw = 0;
  var speedIdx = 1;
  try { var sv = +localStorage.getItem('astrolms-sky-speed'); if (sv >= 0 && sv < SPEEDS.length) speedIdx = sv; } catch (x) { /* ignore */ }
  if (reduce) speedIdx = 0;
  var simMs = Date.now(), lastReal = performance.now();
  var mouse = { x: -1e4, y: -1e4, on: false, fade: 0 };
  var clockEl, speedEl, pill;

  function setupCamera() {
    mobile = W < 700;
    var alt = mobile ? VIEW_MOBILE.alt : VIEW.alt, fov = mobile ? VIEW_MOBILE.fov : VIEW.fov;
    CY = mobile ? VIEW_MOBILE.cy : VIEW.cy;
    F = vec(VIEW.az, alt);
    R = [Math.cos(VIEW.az * D2R), -Math.sin(VIEW.az * D2R), 0];
    U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
    K = (W / 2) / (2 * Math.tan(fov / 2 * D2R / 2));
    minFrame = mobile ? 33 : 0;
  }
  function project(v) {
    var d = dot(v, F);
    if (d < -0.2) return null;
    var k = 2 * K / (1 + d);
    return [W / 2 + dot(v, R) * k, H * CY - dot(v, U) * k];
  }
  function setup() {
    var dpr = Math.min(window.innerWidth < 700 ? 1.5 : 2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    setupCamera();
    if (!field.length) {
      var n = W < 700 ? 550 : 900;
      for (var i = 0; i < n; i++) {
        field.push({ ra: Math.random() * 24, dec: Math.asin(Math.random() * 2 - 1) / D2R, m: 4 + Math.random() * 2.2,
          c: Math.random() < 0.15 ? '#BAE6FD' : Math.random() < 0.12 ? '#FDE68A' : '#E6E8FF', tw: Math.random() * 6.28 });
      }
    }
  }

  function starR(m) { return Math.max(0.5, 3.6 - m * 0.68); }
  function ext(alt) { return alt < 0 ? 0 : Math.min(1, 0.25 + alt / 14); }   // ดาวใกล้ขอบฟ้าจางลง
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }

  /* ======================= วาด ======================= */
  function frame(now) {
    window.requestAnimationFrame(frame);
    var dt = now - lastReal; lastReal = now;
    if (document.hidden) return;
    simMs += dt * SPEEDS[speedIdx].k;
    if (minFrame && now - lastDraw < minFrame) return;
    lastDraw = now;
    var lst = lstHours(simMs), t = now / 1000, pts = [];
    ctx.clearRect(0, 0, W, H);

    // ท้องฟ้าไล่สี สว่างเล็กน้อยใกล้ขอบฟ้า
    var g0 = ctx.createLinearGradient(0, 0, 0, H);
    g0.addColorStop(0, '#05070e'); g0.addColorStop(0.55, '#0B1226'); g0.addColorStop(0.85, '#16214A');
    ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);

    // เส้นมุมเงย 30° / 60°
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(129,140,248,.10)'; ctx.setLineDash([3, 7]);
    [30, 60].forEach(function (a) {
      ctx.beginPath(); var first = true;
      for (var az = VIEW.az - 100; az <= VIEW.az + 100; az += 3) {
        var p = project(vec(az, a)); if (!p) continue;
        if (first) { ctx.moveTo(p[0], p[1]); first = false; } else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // ดาวพื้นหลัง (หมุนไปพร้อมทรงกลมฟ้า)
    for (var i = 0; i < field.length; i++) {
      var s = field[i], v = horiz(s.ra, s.dec, lst);
      if (v[3] < 0) continue;
      var p = project(v); if (!p) continue;
      var a = ext(v[3]) * (reduce ? 0.7 : 0.55 + 0.25 * Math.sin(t * 1.4 + s.tw)) * (6.5 - s.m) / 2.5;
      ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.fillStyle = s.c; circle(p[0], p[1], starR(s.m));
      pts.push({ x: p[0], y: p[1], big: false });
    }
    ctx.globalAlpha = 1;

    // กลุ่มดาว
    C.forEach(function (con) {
      var P = con.s.map(function (st) {
        var v = horiz(st[0], st[1], lst); if (v[3] < -2) return null;
        var p = project(v); return p ? { x: p[0], y: p[1], alt: v[3], m: st[2], c: st[3] } : null;
      });
      ctx.lineWidth = 1;
      con.l.forEach(function (ln) {
        var p = P[ln[0]], q = P[ln[1]]; if (!p || !q || p.alt < 0 || q.alt < 0) return;
        ctx.strokeStyle = 'rgba(129,140,248,' + 0.32 * Math.min(ext(p.alt), ext(q.alt)) + ')';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      });
      var vis = P.filter(function (p) { return p && p.alt > 0; });
      vis.forEach(function (p) {
        var r = starR(p.m), tw = reduce ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + p.x * 0.01);
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
        g.addColorStop(0, p.c + 'AA'); g.addColorStop(1, p.c + '00');
        ctx.globalAlpha = ext(p.alt) * tw; ctx.fillStyle = g; circle(p.x, p.y, r * 5);
        ctx.fillStyle = p.c; circle(p.x, p.y, r); ctx.globalAlpha = 1;
        pts.push({ x: p.x, y: p.y, big: true });
      });
      if (vis.length >= 2) {
        var cx = 0, top = 1e9;
        vis.forEach(function (p) { cx += p.x; top = Math.min(top, p.y); });
        ctx.globalAlpha = 0.45; ctx.fillStyle = '#A5B4FC'; ctx.font = '500 11px "IBM Plex Sans Thai", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('กลุ่มดาว' + con.th, cx / vis.length, top - 12); ctx.globalAlpha = 1;
      }
    });
    var pol = project(horiz(2.530, 89.26, lst));
    if (pol) { ctx.fillStyle = 'rgba(253,230,138,.75)'; ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif'; ctx.textAlign = 'left'; ctx.fillText('★ ดาวเหนือ', pol[0] + 8, pol[1] + 4); }

    // เส้นแสงตามเมาส์/นิ้ว
    mouse.fade += ((mouse.on ? 1 : 0) - mouse.fade) * 0.08;
    if (mouse.fade > 0.01) {
      var RR = mobile ? 130 : 170, near = [];
      pts.forEach(function (q) { var d = Math.hypot(q.x - mouse.x, q.y - mouse.y); if (d < RR) near.push([q, d]); });
      near.sort(function (a, b) { return a[1] - b[1]; });
      near.slice(0, 14).forEach(function (n) {
        var q = n[0], al = (1 - n[1] / RR) * 0.75 * mouse.fade;
        var lg = ctx.createLinearGradient(mouse.x, mouse.y, q.x, q.y);
        lg.addColorStop(0, 'rgba(56,189,248,' + al + ')'); lg.addColorStop(1, 'rgba(129,140,248,' + al * 0.4 + ')');
        ctx.strokeStyle = lg; ctx.lineWidth = q.big ? 1.2 : 0.8;
        ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      });
      var mg = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 26);
      mg.addColorStop(0, 'rgba(186,230,253,' + 0.5 * mouse.fade + ')'); mg.addColorStop(1, 'rgba(186,230,253,0)');
      ctx.fillStyle = mg; circle(mouse.x, mouse.y, 26);
    }

    // ขอบฟ้า: เนินเขาเตี้ย ๆ
    var hz = [];
    for (var az = VIEW.az - 110; az <= VIEW.az + 110; az += 1.5) {
      var hp = project(vec(az, 0.6 + 1.4 * Math.sin(az * 0.21) * Math.sin(az * 0.053) + 0.8 * Math.sin(az * 0.7)));
      if (hp) hz.push(hp);
    }
    if (hz.length) {
      var minY = 1e9; hz.forEach(function (p) { minY = Math.min(minY, p[1]); });
      ctx.beginPath(); ctx.moveTo(hz[0][0], H);
      hz.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      ctx.lineTo(hz[hz.length - 1][0], H); ctx.closePath();
      var gg = ctx.createLinearGradient(0, minY, 0, H); gg.addColorStop(0, '#0b1020'); gg.addColorStop(1, '#03040a');
      ctx.fillStyle = gg; ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,.35)'; ctx.beginPath();
      hz.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    }
    [[0, 'N', 'ทิศเหนือ'], [45, 'NE', 'ตะวันออกเฉียงเหนือ'], [90, 'E', 'ทิศตะวันออก'], [135, 'SE', 'ตะวันออกเฉียงใต้'], [315, 'NW', 'ตะวันตกเฉียงเหนือ']].forEach(function (d) {
      var p = project(vec(d[0], 0)); if (!p || p[0] < 20 || p[0] > W - 20) return;
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(251,191,36,.85)'; ctx.font = '700 13px "Chakra Petch", sans-serif'; ctx.fillText(d[1], p[0], p[1] + 22);
      ctx.fillStyle = 'rgba(203,213,225,.55)'; ctx.font = '11px "IBM Plex Sans Thai", sans-serif'; ctx.fillText(d[2], p[0], p[1] + 38);
    });

    if (clockEl) clockEl.textContent = new Date(simMs).toLocaleTimeString('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' }) + ' น.';
  }

  /* ======================= นาฬิกาท้องฟ้าจำลอง (เล็ก) ======================= */
  function buildPill() {
    pill = document.createElement('div');
    pill.className = 'sky-pill';
    pill.innerHTML = '<button type="button" class="sky-pill-main" aria-label="นาฬิกาท้องฟ้าจำลอง แตะเพื่อเปลี่ยนความเร็ว">' +
      '<span class="sky-pill-dot"></span><span class="sky-pill-label">ท้องฟ้าชลบุรี</span><b class="sky-pill-time">--:--</b>' +
      '<span class="sky-pill-speed"></span></button>' +
      '<div class="sky-pill-menu" role="group" aria-label="ความเร็วท้องฟ้า">' +
      SPEEDS.map(function (s, i) { return '<button type="button" data-i="' + i + '"><b>' + s.label + '</b><small>' + s.hint + '</small></button>'; }).join('') +
      '<div class="sky-pill-note">มองทิศตะวันออกเฉียงเหนือ · ละติจูด ' + OBS.lat + '° N<br>' +
      '<button type="button" class="sky-pill-now">↺ กลับเวลาปัจจุบัน</button></div></div>';
    document.body.appendChild(pill);
    clockEl = pill.querySelector('.sky-pill-time');
    speedEl = pill.querySelector('.sky-pill-speed');
    pill.querySelector('.sky-pill-main').onclick = function (e) { e.stopPropagation(); pill.classList.toggle('open'); };
    pill.querySelector('.sky-pill-menu').onclick = function (e) {
      e.stopPropagation();
      var b = e.target.closest('[data-i]');
      if (b) { setSpeed(+b.dataset.i); pill.classList.remove('open'); }
      if (e.target.closest('.sky-pill-now')) { simMs = Date.now(); pill.classList.remove('open'); }
    };
    document.addEventListener('click', function () { pill.classList.remove('open'); });
    setSpeed(speedIdx);
    // ซ่อนตอนทำใบงาน (ไม่บังแถบส่งงาน)
    var hideOnWs = function () { pill.classList.toggle('hidden', /^#\/ws\//.test(location.hash)); };
    window.addEventListener('hashchange', hideOnWs); hideOnWs();
  }
  function setSpeed(i) {
    speedIdx = i;
    try { localStorage.setItem('astrolms-sky-speed', String(i)); } catch (x) { /* ignore */ }
    if (speedEl) speedEl.textContent = SPEEDS[i].k === 1 ? '' : SPEEDS[i].label;
    if (pill) Array.prototype.forEach.call(pill.querySelectorAll('[data-i]'), function (b) { b.classList.toggle('on', +b.dataset.i === i); });
  }

  /* ======================= เริ่มทำงาน ======================= */
  function start() {
    cv = document.createElement('canvas');
    cv.id = 'astro-sky';
    cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    ctx = cv.getContext('2d');
    setup();
    buildPill();
    window.addEventListener('resize', setup);
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
    window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) { mouse.x = t.clientX; mouse.y = t.clientY; mouse.on = true; } }, { passive: true });
    window.addEventListener('touchend', function () { mouse.on = false; });
    document.addEventListener('mouseleave', function () { mouse.on = false; });
    window.requestAnimationFrame(frame);
  }
  window.AstroSky = { setSpeed: setSpeed, now: function () { simMs = Date.now(); }, OBS: OBS, VIEW: VIEW };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
