/**
 * sky.js — พื้นหลังท้องฟ้าจากกลุ่มดาวจริง + เส้นแสงเชื่อมดาวตามเมาส์/นิ้ว
 * ----------------------------------------------------------------------------
 * - วาดกลุ่มดาวจากพิกัดจริง (RA ชั่วโมง, Dec องศา) ด้วยการฉายภาพแบบ gnomonic
 *   ขนาดดาวตามโชติมาตร สีดาวตามอุณหภูมิผิว
 * - เลื่อนเมาส์ / แตะแล้วลากบนมือถือ → เส้นแสงเชื่อมดาวรอบ ๆ มาหาตำแหน่งนั้น
 * - หยุดวาดเมื่อสลับแท็บ (ประหยัดแบตเตอรี่) และเคารพการตั้งค่า "ลดภาพเคลื่อนไหว"
 * เพิ่ม/ย้ายกลุ่มดาว: แก้รายการ CONSTELLATIONS (pos = ตำแหน่งบนจอ 0–1)
 * ----------------------------------------------------------------------------
 */
(function () {
  'use strict';
var CONSTELLATIONS = [
  { th:'กลุ่มดาวนายพราน', en:'Orion', pos:[.80,.60], stars:[
    ['Betelgeuse',5.919,7.41,0.50,'#FFB070'],['Bellatrix',5.419,6.35,1.64,'#CFE0FF'],['Meissa',5.585,9.93,3.39,'#D6E4FF'],
    ['Mintaka',5.533,-0.30,2.23,'#D8E6FF'],['Alnilam',5.604,-1.20,1.69,'#D8E6FF'],['Alnitak',5.679,-1.94,1.77,'#D8E6FF'],
    ['Saiph',5.796,-9.67,2.09,'#D0DEFF'],['Rigel',5.242,-8.20,0.13,'#BCD4FF']],
    lines:[[2,0],[2,1],[0,1],[0,5],[1,3],[3,4],[4,5],[5,6],[3,7]] },
  { th:'กลุ่มดาวหมีใหญ่', en:'Ursa Major', pos:[.24,.24], stars:[
    ['Dubhe',11.062,61.75,1.79,'#FFD9A0'],['Merak',11.031,56.38,2.37,'#F0F4FF'],['Phecda',11.897,53.69,2.44,'#F0F4FF'],
    ['Megrez',12.257,57.03,3.31,'#F0F4FF'],['Alioth',12.900,55.96,1.77,'#F0F4FF'],['Mizar',13.399,54.93,2.27,'#F0F4FF'],['Alkaid',13.792,49.31,1.86,'#D6E4FF']],
    lines:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]] },
  { th:'กลุ่มดาวแคสซิโอเปีย', en:'Cassiopeia', pos:[.62,.12], stars:[
    ['Caph',0.153,59.15,2.27,'#FFF6E0'],['Schedar',0.675,56.54,2.24,'#FFC98A'],['Navi',0.945,60.72,2.15,'#D6E4FF'],
    ['Ruchbah',1.430,60.24,2.66,'#F0F4FF'],['Segin',1.907,63.67,3.35,'#D6E4FF']],
    lines:[[0,1],[1,2],[2,3],[3,4]] },
  { th:'กลุ่มดาวสิงโต', en:'Leo', pos:[.45,.40], stars:[
    ['Regulus',10.139,11.97,1.35,'#CFE0FF'],['η Leo',10.122,16.76,3.48,'#F4F6FF'],['Algieba',10.333,19.84,2.08,'#FFC98A'],
    ['Adhafera',10.278,23.42,3.43,'#F4F6FF'],['Rasalas',9.879,26.01,3.88,'#FFD9A0'],['ε Leo',9.764,23.77,2.98,'#FFE8B0'],
    ['Zosma',11.235,20.52,2.56,'#F4F6FF'],['Chertan',11.237,15.43,3.33,'#F4F6FF'],['Denebola',11.818,14.57,2.14,'#F4F6FF']],
    lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,8],[8,7],[7,0],[6,7]] },
  { th:'กลุ่มดาวแมงป่อง', en:'Scorpius', pos:[.14,.70], stars:[
    ['Acrab',16.091,-19.81,2.62,'#CFE0FF'],['Dschubba',16.006,-22.62,2.29,'#CFE0FF'],['π Sco',15.981,-26.11,2.89,'#CFE0FF'],
    ['σ Sco',16.353,-25.59,2.89,'#D6E4FF'],['Antares',16.490,-26.43,1.06,'#FF7A55'],['τ Sco',16.598,-28.22,2.82,'#CFE0FF'],
    ['ε Sco',16.836,-34.29,2.29,'#FFC98A'],['μ Sco',16.864,-38.05,3.00,'#CFE0FF'],['ζ Sco',16.910,-42.36,3.62,'#FFC98A'],
    ['η Sco',17.203,-43.24,3.33,'#F4F6FF'],['Sargas',17.622,-43.00,1.86,'#FFF0C8'],['ι Sco',17.793,-40.13,2.99,'#FFF0C8'],
    ['κ Sco',17.708,-39.03,2.39,'#CFE0FF'],['Shaula',17.560,-37.10,1.62,'#CFE0FF'],['Lesath',17.512,-37.30,2.70,'#CFE0FF']],
    lines:[[0,1],[1,2],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14]] },
  { th:'กลุ่มดาวกางเขนใต้', en:'Crux', pos:[.93,.88], stars:[
    ['Acrux',12.443,-63.10,0.77,'#BCD4FF'],['Gacrux',12.519,-57.11,1.59,'#FF9A6A'],['Mimosa',12.795,-59.69,1.25,'#BCD4FF'],['δ Cru',12.252,-58.75,2.79,'#CFE0FF']],
    lines:[[0,1],[2,3]] }
];

  var LINE = 'rgba(129,140,248,.28)';           // สีเส้นกลุ่มดาว
  var GLOW = [125, 211, 252];                    // สีแสงวิ่งบนเส้น
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv, ctx, W, H, field = [], drawn = [], all = [], t0 = performance.now();
  var mouse = { x: -9999, y: -9999, on: false, fade: 0 };

  function project(con, scale) {
    var n = con.stars.length, ra0 = 0, de0 = 0;
    con.stars.forEach(function (s) { ra0 += s[1]; de0 += s[2]; });
    ra0 = ra0 / n * 15 * Math.PI / 180; de0 = de0 / n * Math.PI / 180;
    return con.stars.map(function (st) {
      var ra = st[1] * 15 * Math.PI / 180, de = st[2] * Math.PI / 180;
      var cosc = Math.sin(de0) * Math.sin(de) + Math.cos(de0) * Math.cos(de) * Math.cos(ra - ra0);
      var x = Math.cos(de) * Math.sin(ra - ra0) / cosc;
      var y = (Math.cos(de0) * Math.sin(de) - Math.sin(de0) * Math.cos(de) * Math.cos(ra - ra0)) / cosc;
      // ทิศตะวันออกอยู่ซ้าย เหมือนมองท้องฟ้าจริง
      return { x: con.pos[0] * W - x * scale, y: con.pos[1] * H - y * scale, mag: st[3], color: st[4], tw: Math.random() * 6.28, big: true };
    });
  }

  function setup() {
    var dpr = Math.min(window.innerWidth < 700 ? 1.5 : 2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var scale = Math.min(W, H) * (W < 700 ? 1.15 : 0.82);
    drawn = CONSTELLATIONS.map(function (con) { return { con: con, pts: project(con, scale) }; });
    field = [];
    var count = Math.round(W * H / (W < 700 ? 5200 : 4200));
    for (var i = 0; i < count; i++) {
      field.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 0.9 + 0.25, a: Math.random() * 0.5 + 0.2,
        tw: Math.random() * 6.28, c: Math.random() < 0.15 ? '186,230,253' : Math.random() < 0.1 ? '251,191,36' : '230,232,255' });
    }
    all = field.slice();
    drawn.forEach(function (d) { all = all.concat(d.pts); });
  }

  function move(x, y) { mouse.x = x; mouse.y = y; mouse.on = true; }

  function dot(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }

  function frame(now) {
    window.requestAnimationFrame(frame);
    if (document.hidden) return;
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    mouse.fade += ((mouse.on ? 1 : 0) - mouse.fade) * 0.08;

    // ละอองดาว
    field.forEach(function (s) {
      var a = s.a * (reduce ? 1 : 0.65 + 0.35 * Math.sin(t * 1.3 + s.tw));
      dot(s.x, s.y, s.r, 'rgba(' + s.c + ',' + a + ')');
    });

    // เส้นแสงเชื่อมดาวรอบเมาส์/นิ้ว
    if (mouse.fade > 0.01) {
      var R = W < 700 ? 130 : 170, near = [];
      all.forEach(function (s) { var d = Math.hypot(s.x - mouse.x, s.y - mouse.y); if (d < R) near.push([s, d]); });
      near.sort(function (a, b) { return a[1] - b[1]; });
      near = near.slice(0, 14);
      near.forEach(function (n) {
        var s = n[0], a = (1 - n[1] / R) * 0.75 * mouse.fade;
        var g = ctx.createLinearGradient(mouse.x, mouse.y, s.x, s.y);
        g.addColorStop(0, 'rgba(56,189,248,' + a + ')'); g.addColorStop(1, 'rgba(129,140,248,' + a * 0.4 + ')');
        ctx.strokeStyle = g; ctx.lineWidth = s.big ? 1.2 : 0.8;
        ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(s.x, s.y); ctx.stroke();
      });
      for (var i = 0; i < near.length; i++) for (var j = i + 1; j < near.length; j++) {
        var p = near[i][0], q = near[j][0], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < R * 0.55) {
          ctx.strokeStyle = 'rgba(165,180,252,' + (1 - d / (R * 0.55)) * 0.3 * mouse.fade + ')'; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      var mg = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 26);
      mg.addColorStop(0, 'rgba(186,230,253,' + 0.5 * mouse.fade + ')'); mg.addColorStop(1, 'rgba(186,230,253,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 26, 0, 6.283); ctx.fill();
    }

    // กลุ่มดาว: เส้นค่อย ๆ ลากออกตอนเปิดหน้า + แสงวิ่งไปตามเส้น
    var grow = reduce ? 1 : Math.min(1, t / 2.4);
    drawn.forEach(function (d, ci) {
      var pts = d.pts, con = d.con;
      con.lines.forEach(function (ln, li) {
        var p = pts[ln[0]], q = pts[ln[1]], k = Math.max(0, Math.min(1, grow * 1.6 - li * 0.05));
        if (!k) return;
        ctx.strokeStyle = LINE; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k); ctx.stroke();
        if (!reduce && k === 1) {
          var u = (t * 0.12 + li * 0.37 + ci * 0.21) % 1, gx = p.x + (q.x - p.x) * u, gy = p.y + (q.y - p.y) * u;
          var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 6);
          g.addColorStop(0, 'rgba(' + GLOW + ',.55)'); g.addColorStop(1, 'rgba(' + GLOW + ',0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 6, 0, 6.283); ctx.fill();
        }
      });
      pts.forEach(function (s) {
        var r = Math.max(0.9, 3.4 - s.mag * 0.72), tw = reduce ? 1 : 0.8 + 0.2 * Math.sin(t * 2 + s.tw);
        var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 5);
        g.addColorStop(0, s.color + 'AA'); g.addColorStop(1, s.color + '00');
        ctx.globalAlpha = tw * grow;
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, r * 5, 0, 6.283); ctx.fill();
        dot(s.x, s.y, r, s.color);
        ctx.globalAlpha = 1;
      });
      var minY = Math.min.apply(null, pts.map(function (p) { return p.y; }));
      var cx = pts.reduce(function (a, p) { return a + p.x; }, 0) / pts.length;
      ctx.globalAlpha = 0.4 * grow; ctx.fillStyle = '#A5B4FC';
      ctx.font = '500 11px "IBM Plex Sans Thai", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(con.th, cx, minY - 12);
      ctx.globalAlpha = 1;
    });
  }

  function start() {
    cv = document.createElement('canvas');
    cv.id = 'astro-sky';
    cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    ctx = cv.getContext('2d');
    setup();
    window.addEventListener('resize', setup);
    window.addEventListener('pointermove', function (e) { move(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
    window.addEventListener('touchend', function () { mouse.on = false; });
    document.addEventListener('mouseleave', function () { mouse.on = false; });
    window.requestAnimationFrame(frame);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
