/**
 * admin.js — หลังบ้านครู (Mission Control)
 * แท็บ: ภาพรวมคะแนน · เช็คชื่อ · ใบงาน/กำหนดส่ง · ตรวจงาน · นักเรียน
 */
(function () {
  'use strict';
  var CFG = window.LMS_CONFIG;
  var icon = UI.icon, esc = UI.esc;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var main = $('#main');
  var S = { init: null, tab: 'overview', room: '', grade: { asg: '', room: '', data: null, idx: -1 }, poll: null, timer: null };

  var TABS = [
    ['overview', 'trophy', 'ภาพรวมคะแนน'], ['checkin', 'checkin', 'เช็คชื่อ'],
    ['assign', 'book', 'ใบงาน & กำหนดส่ง'], ['grade', 'edit', 'ตรวจงาน'], ['students', 'users', 'นักเรียน / LINE']
  ];

  /* ============================ เข้าสู่ระบบ ============================ */

  async function boot() {
    if (CFG.MOCK) API.mock = true;
    var key = sessionStorage.getItem('astrolms-admin');
    if (key) { API.adminKey = key; if (await loadInit()) return renderApp(); }
    renderLogin();
  }

  async function loadInit() {
    try {
      S.init = await API.call('adminInit');
      S.room = S.room || (S.init.rooms[0] && S.init.rooms[0].room) || '';
      return true;
    } catch (e) {
      if (e.code === 'ADMIN_DENIED') sessionStorage.removeItem('astrolms-admin');
      UI.toast(e.message, 'err');
      return false;
    }
  }

  function renderLogin() {
    main.innerHTML = '<div class="view"><div class="card card-glow" style="max-width:420px;margin:40px auto">' +
      '<p class="eyebrow">Teacher Access</p><h1>หลังบ้านครู</h1><p class="muted">กรอกรหัสผู้ดูแล (ADMIN_KEY) ที่ตั้งไว้ใน Apps Script</p>' +
      '<form id="loginForm"><label class="field"><span>รหัสผู้ดูแล</span><input class="input" type="password" id="key" required autocomplete="current-password"></label>' +
      '<button class="btn btn-primary btn-block">' + icon('key') + ' เข้าสู่ Mission Control</button></form>' +
      (CFG.MOCK ? '<p class="small muted" style="margin-top:12px">โหมดทดลอง: รหัสคือ <b>demo</b></p>' : '') + '</div></div>';
    $('#key').focus();
    $('#loginForm').onsubmit = async function (e) {
      e.preventDefault();
      API.adminKey = $('#key').value.trim();
      if (await loadInit()) { sessionStorage.setItem('astrolms-admin', API.adminKey); renderApp(); }
    };
  }

  function renderApp() {
    $('#logoutBtn').hidden = false;
    $('#logoutBtn').onclick = function () { sessionStorage.removeItem('astrolms-admin'); location.reload(); };
    if (S.init.sheetUrl && S.init.sheetUrl.indexOf('http') === 0) { $('#sheetLink').hidden = false; $('#sheetLink').href = S.init.sheetUrl; }
    main.innerHTML = '<div class="view"><div class="adm-tabs" id="tabs">' + TABS.map(function (t) {
      return '<button data-tab="' + t[0] + '">' + icon(t[1]) + t[2] + '</button>';
    }).join('') + '</div><div id="pane"></div></div>';
    $('#tabs').onclick = function (e) { var b = e.target.closest('[data-tab]'); if (b) switchTab(b.dataset.tab); };
    switchTab(S.tab);
  }

  function switchTab(t) {
    S.tab = t;
    clearInterval(S.poll); clearInterval(S.timer);
    $$('#tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    var pane = $('#pane');
    pane.innerHTML = UI.loadingHTML('กำลังโหลด...');
    ({ overview: tabOverview, checkin: tabCheckin, assign: tabAssign, grade: tabGrade, students: tabStudents })[t](pane);
  }

  function roomSelect(id, value, withAll) {
    return '<select class="input" id="' + id + '">' + (withAll ? '<option value="">ทุกห้อง</option>' : '') +
      S.init.rooms.map(function (r) {
        return '<option value="' + esc(r.room) + '"' + (r.room === value ? ' selected' : '') + '>' + esc(r.room) + ' (' + r.count + ' คน)</option>';
      }).join('') + '</select>';
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> ' + (label || 'กำลังทำงาน...'); }
    else { btn.disabled = false; btn.innerHTML = btn.dataset.label; }
  }

  /* ============================ ภาพรวมคะแนน ============================ */

  async function tabOverview(pane) {
    pane.innerHTML = '<div class="card"><div class="row-between" style="margin-bottom:14px"><div class="row">' + roomSelect('ovRoom', S.room) + '</div>' +
      '<div class="row"><button class="btn btn-sm" id="csvBtn">' + icon('download') + ' CSV</button>' +
      '<button class="btn btn-sm btn-gold" id="rebuildBtn">' + icon('refresh') + ' คำนวณ 6_Master_Scores</button></div></div>' +
      '<div id="ovBody">' + UI.loadingHTML('กำลังรวมคะแนน...') + '</div></div>';
    var rows = [];
    async function load() {
      S.room = $('#ovRoom').value;
      try {
        rows = await API.call('classReport', { room: S.room });
        if (!$('#ovBody')) return; // ครูเปลี่ยนแท็บไปแล้ว
        var g = {};
        rows.forEach(function (r) { g[r.grade] = (g[r.grade] || 0) + 1; });
        var gradeOrder = ['4', '3.5', '3', '2.5', '2', '1.5', '1', '0', 'ร'];
        $('#ovBody').innerHTML =
          '<div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:14px">' + gradeOrder.filter(function (k) { return g[k]; }).map(function (k) {
            return '<span class="chip plain ' + (k === 'ร' || k === '0' ? 'overdue' : 'todo') + '">เกรด ' + k + ' : ' + g[k] + ' คน</span>';
          }).join('') + '<span class="chip plain review">ผูก LINE แล้ว ' + rows.filter(function (r) { return r.bound; }).length + '/' + rows.length + '</span></div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>เลขที่</th><th>เลขประจำตัว</th><th>ชื่อ-นามสกุล</th><th class="num">เช็คชื่อ</th>' +
          '<th class="num">ส่งงาน</th><th class="num">ค้างบังคับ</th><th class="num">คะแนนรวม</th><th class="num">ร้อยละ</th><th class="num">เกรด</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + esc(r.no) + '</td><td>' + esc(r.id) + (r.bound ? '' : ' <span class="small muted">(ยังไม่ผูก)</span>') + '</td><td>' + esc(r.name) + '</td>' +
              '<td class="num">' + r.attendance.attended + '/' + r.attendance.issued + '</td>' +
              '<td class="num">' + (r.counts.done + r.counts.late) + '/' + r.counts.all + (r.counts.late ? ' <span class="small" style="color:var(--late)">(ช้า ' + r.counts.late + ')</span>' : '') + '</td>' +
              '<td class="num" style="color:' + (r.missing ? 'var(--over)' : 'inherit') + '">' + r.missing + '</td>' +
              '<td class="num">' + r.total + '/' + r.max + '</td><td class="num">' + r.percent.toFixed(2) + '</td>' +
              '<td class="num"><b style="color:' + (r.grade === 'ร' ? 'var(--over)' : 'var(--gold)') + '">' + r.grade + '</b></td></tr>';
          }).join('') + '</tbody></table></div>';
      } catch (e) { if ($('#ovBody')) $('#ovBody').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
    }
    $('#ovRoom').onchange = load;
    $('#rebuildBtn').onclick = async function () {
      busy(this, true, 'กำลังคำนวณ...');
      try {
        var r = await API.call('rebuild');
        UI.toast('อัปเดต 6_Master_Scores แล้ว (' + r.students + ' คน, ' + r.assignments + ' ใบงาน)', 'ok');
      } catch (e) { UI.toast(e.message, 'err'); }
      busy(this, false);
    };
    $('#csvBtn').onclick = function () {
      var head = ['เลขที่', 'เลขประจำตัว', 'ชื่อ-นามสกุล', 'ชั้น/ห้อง', 'มาเรียน', 'คาบทั้งหมด', 'คะแนนเช็คชื่อ', 'คะแนนรวม', 'คะแนนเต็ม', 'ร้อยละ', 'งานบังคับค้าง', 'เกรด'];
      var lines = [head].concat(rows.map(function (r) {
        return [r.no, r.id, r.name, r.room, r.attendance.attended, r.attendance.issued, r.attendance.score, r.total, r.max, r.percent, r.missing, r.grade];
      })).map(function (a) { return a.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); });
      var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'คะแนน-' + (S.room || 'ทุกห้อง').replace(/\//g, '-') + '.csv';
      a.click();
    };
    load();
  }

  /* ============================ เช็คชื่อ ============================ */

  async function tabCheckin(pane) {
    // วันที่วันนี้ (เวลาไทย) รูปแบบ yyyy-mm-dd สำหรับปฏิทิน
    var todayISO = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    var lastPeriods = [];
    try { lastPeriods = JSON.parse(localStorage.getItem('astrolms-last-periods') || '[]'); } catch (x) { /* ignore */ }
    pane.innerHTML = '<div class="grid grid-2">' +
      '<div class="card"><div class="card-title">' + icon('sparkle') + '<h3>สุ่มรหัสเช็คอิน 5 หลัก</h3></div>' +
      '<div class="form-grid"><label class="field"><span>ห้อง</span>' + roomSelect('ciRoom', S.room) + '</label>' +
      '<label class="field"><span>วันที่</span><input class="input" type="date" id="ciDate" value="' + todayISO + '"></label>' +
      '<label class="field"><span>หมดอายุใน</span><select class="input" id="ciMin"><option value="5">5 นาที</option><option value="10">10 นาที</option><option value="15" selected>15 นาที</option><option value="30">30 นาที</option><option value="60">60 นาที</option></select></label></div>' +
      '<div class="field" style="margin:14px 0 0"><span>คาบที่สอน <small class="muted">(เลือกได้มากกว่า 1 คาบ · คาบคู่จะนับคะแนนเช็คชื่อเป็น 2 คาบ)</small></span>' +
      '<div class="period-chips" id="ciPeriods">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
        return '<label><input type="checkbox" value="' + n + '"' + (lastPeriods.indexOf(n) >= 0 ? ' checked' : '') + '><span>คาบ ' + n + '</span></label>';
      }).join('') + '</div><div class="small muted" id="ciPreview" style="margin-top:8px"></div></div>' +
      '<button class="btn btn-primary btn-block" id="genBtn" style="margin-top:14px">' + icon('sparkle') + ' สุ่มรหัสและแสดงบนจอ</button></div>' +
      '<div class="card" id="ciLive"><div class="empty" style="padding:20px">' + icon('telescope') + '<p>รหัสที่สุ่มจะแสดงที่นี่ พร้อมจำนวนนักเรียนที่เช็คอินแบบสด</p></div></div>' +
      '</div><div class="card" style="margin-top:16px"><div class="card-title">' + icon('list') + '<h3>รหัสล่าสุด</h3></div><div id="ciList"></div></div>';
    $('#ciRoom').onchange = function () { S.room = this.value; loadList(); };
    function selectedPeriods() {
      return $$('#ciPeriods input:checked').map(function (i) { return +i.value; }).sort(function (a, b) { return a - b; });
    }
    // ข้อความที่บันทึกลงชีต เช่น "2 ธ.ค. 69 · คาบ 3, 4"
    function periodText() {
      var d = $('#ciDate').value, ps = selectedPeriods();
      if (!d || !ps.length) return '';
      var th = new Date(d + 'T12:00:00+07:00').toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: '2-digit' });
      return th + ' · คาบ ' + ps.join(', ');
    }
    function updatePreview() {
      var t = periodText(), n = selectedPeriods().length;
      $('#ciPreview').innerHTML = t ? 'จะบันทึกเป็น: <b style="color:var(--gold)">' + esc(t) + '</b>' + (n > 1 ? ' (นับเป็น ' + n + ' คาบ)' : '') : 'เลือกวันที่และคาบอย่างน้อย 1 คาบ';
    }
    $('#ciDate').onchange = updatePreview;
    $('#ciPeriods').onchange = updatePreview;
    updatePreview();
    $('#genBtn').onclick = async function () {
      var period = periodText();
      if (!period) return UI.toast('กรุณาเลือกวันที่และคาบอย่างน้อย 1 คาบ', 'err');
      try { localStorage.setItem('astrolms-last-periods', JSON.stringify(selectedPeriods())); } catch (x) { /* ignore */ }
      busy(this, true, 'กำลังสุ่ม...');
      try {
        var r = await API.call('genCode', { room: $('#ciRoom').value, period: period, minutes: $('#ciMin').value });
        showLive(r.code, r.expire, r.room);
        loadList();
      } catch (e) { UI.toast(e.message, 'err'); }
      busy(this, false);
    };
    async function loadList() {
      try {
        var list = await API.call('codes', { room: $('#ciRoom').value, limit: 30 });
        if (!$('#ciList')) return;
        $('#ciList').innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>รหัส</th><th>ห้อง</th><th>วันที่/คาบ</th><th>หมดอายุ</th><th class="num">มาเรียน</th><th>สถานะ</th><th></th></tr></thead><tbody>' +
          list.map(function (c) {
            return '<tr><td class="mono" style="color:var(--gold)">' + esc(c.code) + '</td><td>' + esc(c.room) + '</td><td>' + esc(c.period) + '</td><td>' + UI.fmtDate(c.expire) + '</td>' +
              '<td class="num">' + c.count + '/' + c.roomSize + (c.periods > 1 ? '<br><span class="small muted">' + c.periods + ' คาบ</span>' : '') + '</td><td>' + (c.active ? '<span class="chip done">เปิดอยู่</span>' : '<span class="chip todo">ปิดแล้ว</span>') + '</td>' +
              '<td><button class="btn btn-sm" data-show="' + esc(c.code) + '" data-exp="' + esc(c.expire) + '" data-room="' + esc(c.room) + '">ดูรายชื่อ</button> ' +
              (c.active ? '<button class="btn btn-sm btn-danger" data-close="' + esc(c.code) + '">ปิดรหัส</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="muted">ยังไม่มีรหัสของห้องนี้</p>';
      } catch (e) { $('#ciList').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
    }
    $('#ciList').onclick = async function (e) {
      var s = e.target.closest('[data-show]'), c = e.target.closest('[data-close]');
      if (s) showLive(s.dataset.show, s.dataset.exp, s.dataset.room);
      if (c && await UI.confirm('ปิดรหัส ' + c.dataset.close + '?', 'นักเรียนจะใช้รหัสนี้เช็คอินไม่ได้อีก', 'ปิดรหัส', 'btn-danger')) {
        try { await API.call('closeCode', { code: c.dataset.close }); UI.toast('ปิดรหัสแล้ว', 'ok'); loadList(); } catch (x) { UI.toast(x.message, 'err'); }
      }
    };
    loadList();
  }

  function showLive(code, expire, room) {
    clearInterval(S.poll); clearInterval(S.timer);
    var box = $('#ciLive');
    box.innerHTML = '<div class="row-between"><span class="eyebrow">รหัสเช็คอิน ' + esc(room) + '</span><button class="btn btn-sm" id="projBtn">เต็มจอ (โปรเจกเตอร์)</button></div>' +
      '<div class="big-code">' + esc(code) + '</div><div class="countdown" id="cd"></div>' +
      '<p class="muted small" style="text-align:center">เช็คอินแล้ว <b id="liveCount" style="color:var(--ok);font-size:1.2rem">-</b> คน</p><div id="liveNames" class="small muted"></div>';
    function tick() {
      var left = new Date(expire) - Date.now();
      var el = $('#cd'), pel = $('#pcd');
      var txt = left <= 0 ? 'หมดเวลาแล้ว' : 'เหลือเวลา ' + Math.floor(left / 60000) + ':' + ('0' + Math.floor(left / 1000 % 60)).slice(-2);
      if (el) el.textContent = txt;
      if (pel) pel.textContent = txt;
    }
    async function poll() {
      try {
        var r = await API.call('codeAttendance', { code: code }, { retries: 0 });
        var got = r.students.filter(function (s) { return s.time; });
        var n = $('#liveCount'), pn = $('#pcount');
        if (n) n.textContent = got.length + ' / ' + r.students.length;
        if (pn) pn.textContent = got.length + ' / ' + r.students.length;
        var miss = r.students.filter(function (s) { return !s.time; });
        if ($('#liveNames')) $('#liveNames').innerHTML = miss.length ? 'ยังไม่เช็คอิน: ' + miss.map(function (s) { return esc(s.no + '. ' + s.name); }).join(', ') : '<span style="color:var(--ok)">ครบทุกคนแล้ว 🎉</span>';
      } catch (e) { /* เงียบไว้ */ }
    }
    tick(); poll();
    S.timer = setInterval(tick, 1000);
    S.poll = setInterval(poll, 10000);
    $('#projBtn').onclick = function () {
      var p = document.createElement('div');
      p.className = 'projector';
      p.innerHTML = '<div style="text-align:center"><p class="eyebrow" style="font-size:1.2rem">เช็คอิน ' + esc(room) + ' · ' + esc(CFG.COURSE) + '</p>' +
        '<div class="big-code" style="font-size:clamp(5rem,18vw,14rem)">' + esc(code) + '</div><div class="countdown" id="pcd" style="font-size:2rem"></div>' +
        '<p style="font-size:1.4rem">เปิด LINE → Rich Menu "เช็คอิน" · มาแล้ว <b id="pcount" style="color:var(--ok)"></b> คน</p>' +
        '<button class="btn" id="projClose">ปิดเต็มจอ</button></div>';
      document.body.appendChild(p);
      tick(); poll();
      $('#projClose').onclick = function () { p.remove(); };
      if (p.requestFullscreen) p.requestFullscreen().catch(function () {});
    };
  }

  /* ============================ ใบงาน & กำหนดส่ง ============================ */

  function toLocalInput(v) {
    if (!v) return '';
    var m = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m && !/Z|[+-]\d\d:?\d\d$/.test(v)) {
      var y = +m[1]; if (y > 2400) y -= 543;
      return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) + 'T' + ('0' + (m[4] || '23')).slice(-2) + ':' + (m[5] || '59');
    }
    var d = new Date(v);
    if (isNaN(d)) return '';
    return new Date(d.getTime() + 7 * 3600000).toISOString().slice(0, 16);
  }

  async function tabAssign(pane) {
    await loadInit();
    var list = S.init.assignments;
    pane.innerHTML = '<div class="card"><div class="row-between" style="margin-bottom:12px"><h3 style="margin:0">ใบงานทั้งหมด (' + list.length + ')</h3>' +
      '<button class="btn btn-sm btn-primary" id="newAsg">' + icon('plus') + ' เพิ่มใบงาน</button></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>รหัส</th><th>บทเรียน</th><th>ชื่อใบงาน</th><th>ไฟล์</th><th class="num">เต็ม</th><th>บังคับ</th><th>กำหนดส่ง</th><th></th></tr></thead><tbody>' +
      list.map(function (a, i) {
        var dues = Object.keys(a.due || {}).map(function (k) { return '<div class="small"><b>' + esc(k === 'default' ? 'ทุกห้อง' : k) + '</b> ' + esc(a.due[k]) + '</div>'; }).join('') || '<span class="muted small">ทุกห้อง ไม่มีกำหนด</span>';
        return '<tr><td class="mono">' + esc(a.id) + '</td><td>' + esc(a.lesson) + '</td><td>' + esc(a.title) + (a.manual ? ' <span class="chip review">มีอัตนัย</span>' : '') + '</td>' +
          '<td class="small muted">' + esc(a.file) + '</td><td class="num">' + a.full + '</td><td>' + (a.required ? '<span class="badge-req">บังคับ</span>' : '-') + '</td><td>' + dues + '</td>' +
          '<td><button class="btn btn-sm" data-edit="' + i + '">' + icon('edit') + ' แก้ไข</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="small muted" style="margin-top:10px">เฉลยของแต่ละใบงานอยู่ในไฟล์ AnswerKeys.gs ฝั่ง Apps Script · ไฟล์ HTML อยู่ในโฟลเดอร์ worksheets/</p></div>' +
      '<div id="asgForm"></div>';
    $('#newAsg').onclick = function () { editAssignment(null); };
    pane.querySelector('tbody').onclick = function (e) { var b = e.target.closest('[data-edit]'); if (b) editAssignment(list[+b.dataset.edit]); };
  }

  function editAssignment(a) {
    var isNew = !a;
    a = a || { id: '', lesson: '', title: '', file: '', full: 10, required: false, due: {} };
    var rooms = S.init.rooms.map(function (r) { return r.room; });
    var due = a.due || {};
    var mode = !Object.keys(due).length ? 'all' : 'custom';
    var dueRow = function (key, label) {
      return '<label class="field"><span>' + esc(label) + '</span><input class="input" type="datetime-local" data-due="' + esc(key) + '" value="' + esc(toLocalInput(due[key])) + '"></label>';
    };
    $('#asgForm').innerHTML = '<div class="card" style="margin-top:16px"><h3>' + (isNew ? 'เพิ่มใบงานใหม่' : 'แก้ไขใบงาน ' + esc(a.id)) + '</h3>' +
      '<div class="form-grid"><label class="field"><span>รหัสใบงาน (a-z 0-9)</span><input class="input" id="fId" value="' + esc(a.id) + '"' + (isNew ? '' : ' readonly') + ' placeholder="ws03"></label>' +
      '<label class="field"><span>บทเรียน</span><input class="input" id="fLesson" value="' + esc(a.lesson) + '" placeholder="บทที่ 3 ระบบสุริยะ"></label>' +
      '<label class="field"><span>ชื่อใบงาน</span><input class="input" id="fTitle" value="' + esc(a.title) + '"></label>' +
      '<label class="field"><span>ชื่อไฟล์ HTML</span><input class="input" id="fFile" value="' + esc(a.file) + '" placeholder="ws03-solar-system.html"></label>' +
      '<label class="field"><span>คะแนนเต็ม</span><input class="input" type="number" min="0" id="fFull" value="' + esc(a.full) + '"></label>' +
      '<label class="field switch"><input type="checkbox" id="fReq"' + (a.required ? ' checked' : '') + '><span style="margin:0">บังคับส่ง (ค้าง = ติด ร)</span></label></div>' +
      '<h3 style="margin-top:18px">กำหนดส่งแยกห้อง</h3><p class="small muted">ช่อง "ค่าเริ่มต้น" ใช้กับทุกห้องที่ไม่ได้กำหนดแยก · เว้นว่างทั้งหมด = ทุกห้อง ไม่มีกำหนดส่ง · ถ้ากรอกเฉพาะบางห้องโดยไม่กรอกค่าเริ่มต้น = มอบหมายเฉพาะห้องนั้น</p>' +
      '<div class="form-grid">' + dueRow('default', 'ค่าเริ่มต้น (ทุกห้อง)') + rooms.map(function (r) { return dueRow(r, r); }).join('') + '</div>' +
      '<div class="row" style="margin-top:16px"><button class="btn btn-ghost" id="fCancel">ยกเลิก</button><span class="spacer"></span><button class="btn btn-primary" id="fSave">' + icon('save') + ' บันทึก</button></div></div>';
    void mode;
    $('#asgForm').scrollIntoView({ behavior: 'smooth' });
    $('#fCancel').onclick = function () { $('#asgForm').innerHTML = ''; };
    $('#fSave').onclick = async function () {
      var d = {};
      $$('[data-due]').forEach(function (inp) { if (inp.value) d[inp.dataset.due] = inp.value.replace('T', ' '); });
      var payload = { id: $('#fId').value.trim(), lesson: $('#fLesson').value.trim(), title: $('#fTitle').value.trim(), file: $('#fFile').value.trim(),
        full: +$('#fFull').value, required: $('#fReq').checked, due: d };
      if (!payload.id || !payload.title || !payload.file) return UI.toast('กรอกรหัส ชื่อใบงาน และชื่อไฟล์ให้ครบ', 'err');
      busy(this, true, 'กำลังบันทึก...');
      try { await API.call('saveAssignment', payload); UI.toast('บันทึกใบงานแล้ว', 'ok'); switchTab('assign'); }
      catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
    };
  }

  /* ============================ ตรวจงาน ============================ */

  async function tabGrade(pane) {
    await loadInit();
    var G = S.grade;
    G.asg = G.asg || (S.init.assignments.filter(function (a) { return a.manual; })[0] || S.init.assignments[0] || {}).id || '';
    G.room = G.room || S.room;
    pane.innerHTML = '<div class="card"><div class="form-grid"><label class="field"><span>ใบงาน</span><select class="input" id="gAsg">' +
      S.init.assignments.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === G.asg ? ' selected' : '') + '>' + esc(a.id + ' · ' + a.title) + (a.manual ? ' (มีอัตนัย)' : '') + '</option>'; }).join('') +
      '</select></label><label class="field"><span>ห้อง</span>' + roomSelect('gRoom', G.room) + '</label>' +
      '<label class="field switch"><input type="checkbox" id="gOnly" checked><span style="margin:0">แสดงเฉพาะที่ส่งแล้ว / มีฉบับร่าง</span></label></div></div>' +
      '<div class="grade-layout" style="margin-top:16px"><div class="card" id="gList"></div><div class="card" id="gDetail"><div class="empty">' + icon('edit') + '<p>เลือกนักเรียนเพื่อตรวจ</p></div></div></div>';
    $('#gAsg').onchange = function () { G.asg = this.value; G.idx = -1; load(); };
    $('#gRoom').onchange = function () { G.room = this.value; S.room = this.value; G.idx = -1; load(); };
    $('#gOnly').onchange = drawList;
    async function load() {
      $('#gList').innerHTML = UI.loadingHTML('กำลังโหลดงานที่ส่ง...');
      try { G.data = await API.call('submissions', { assignmentId: G.asg, room: G.room }); if ($('#gList')) drawList(); }
      catch (e) { $('#gList').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
    }
    load();
  }

  function gradeRows() {
    var G = S.grade, only = $('#gOnly') && $('#gOnly').checked;
    return G.data.list.filter(function (s) { return !only || s.submitted || s.draft; });
  }

  function drawList() {
    var G = S.grade, rows = gradeRows(), d = G.data;
    var sent = d.list.filter(function (s) { return s.submitted; });
    var pend = sent.filter(function (s) { return s.teacher === null; });
    var drafts = d.list.filter(function (s) { return s.draft; });
    $('#gList').innerHTML = '<div class="row-between" style="margin-bottom:10px"><b>' + esc(d.assignment.title) + '</b><span class="small muted">ส่งแล้ว ' + sent.length + '/' + d.list.length + ' · รอตรวจ ' + pend.length + ' · มีร่างยังไม่ส่ง ' + drafts.length + '</span></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>เลขที่</th><th>ชื่อ</th><th>สถานะ</th><th class="num">อัตโนมัติ</th><th class="num">ครูให้</th></tr></thead><tbody>' +
      rows.map(function (s, i) {
        return '<tr class="clickable' + (i === G.idx ? ' sel' : '') + '" data-i="' + i + '"><td>' + esc(s.no) + '</td><td>' + esc(s.name) + '</td><td>' +
          (s.submitted ? '<span class="chip ' + (s.status === 'ส่งช้า' ? 'late' : 'done') + '">' + esc(s.status) + '</span>' + (s.note ? ' <span class="small muted" title="' + esc(s.note) + '">ครูส่งแทน</span>' : '') :
            s.draft ? '<span class="chip review">มีร่าง ' + s.draft.count + ' ข้อ</span>' : '<span class="chip todo">ยังไม่ส่ง</span>') + '</td>' +
          '<td class="num">' + (s.submitted ? s.auto : '-') + '</td><td class="num">' + (s.teacher === null || s.teacher === undefined ? (s.submitted ? '<span style="color:var(--review)">รอตรวจ</span>' : '-') : '<b style="color:var(--gold)">' + s.teacher + '</b>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (rows.length ? '' : '<p class="muted" style="text-align:center;padding:16px">ยังไม่มีนักเรียนห้องนี้ส่งใบงานนี้</p>');
    $('#gList tbody').onclick = function (e) { var tr = e.target.closest('[data-i]'); if (tr) { G.idx = +tr.dataset.i; drawList(); drawDetail(); } };
  }

  function fmtAns(v) {
    if (v === undefined || v === null || v === '') return '<span class="muted">(ไม่ได้ตอบ)</span>';
    if (Array.isArray(v)) return esc(v.join(', '));
    if (typeof v === 'object') return esc(Object.keys(v).map(function (k) { return k + ' = ' + v[k]; }).join(' · '));
    return esc(v);
  }

  function drawDetail() {
    var G = S.grade, rows = gradeRows(), s = rows[G.idx], d = G.data, box = $('#gDetail');
    if (!s) return;
    if (!s.submitted && !s.draft) { box.innerHTML = '<h3>' + esc(s.name) + '</h3><p class="muted">ยังไม่ได้ส่งใบงานนี้ และไม่มีฉบับร่างออนไลน์</p>'; return; }
    var isDraft = !s.submitted;
    var src = isDraft ? { answers: s.draft.answers, detail: s.draft.detail } : s;
    var key = d.key || {}, shown = {};
    var qs = Object.keys(key).map(function (name) {
      var k = key[name], qn = k.q || name, det = (src.detail || {})[name] || {};
      shown[qn] = 1;
      var v = src.answers[qn];
      if (k.field && v && typeof v === 'object') v = v[k.field];
      var cls = k.type === 'manual' ? 'manual' : det.correct ? 'ok' : 'bad';
      var exp = k.type === 'manual' ? '<span class="chip review">ครูตรวจ</span>' :
        '<span class="small muted">เฉลย: ' + esc(Array.isArray(k.answer || k.accept) ? (k.answer || k.accept).join(' / ') : k.answer) + (k.tolerance ? ' ±' + k.tolerance : '') + '</span>';
      return '<div class="ans-q ' + cls + '"><div class="row-between"><b>' + esc(name) + (k.label ? ' · ' + esc(k.label) : '') + '</b>' +
        '<span class="small">' + (k.type === 'manual' ? k.points + ' คะแนน' : (det.got || 0) + '/' + det.max) + '</span></div>' +
        '<pre>' + fmtAns(v) + '</pre>' + exp + '</div>';
    }).join('');
    var extra = Object.keys(src.answers).filter(function (n) { return !shown[n]; }).map(function (n) {
      return '<div class="ans-q manual"><b>' + esc(n) + '</b> <span class="small muted">(ไม่มีเฉลย)</span><pre>' + fmtAns(src.answers[n]) + '</pre></div>';
    }).join('');
    if (isDraft) {
      box.innerHTML = '<div class="row-between"><div><p class="eyebrow">ฉบับร่าง · เลขที่ ' + esc(s.no) + ' · ' + esc(s.id) + '</p><h3 style="margin:0">' + esc(s.name) + '</h3>' +
        '<p class="small muted">บันทึกร่างล่าสุด ' + UI.fmtDate(s.draft.savedAt) + ' · ตอบ ' + s.draft.count + ' ข้อ · คะแนนอัตโนมัติถ้าส่ง ' + s.draft.auto + '</p></div></div>' +
        '<div class="alert warn" style="margin:12px 0">' + icon('alert') + '<div>นักเรียนยังไม่ได้กดส่ง ถ้าครูส่งแทน ระบบจะใช้<b>เวลาบันทึกร่างล่าสุด</b>เป็นเวลาส่ง → สถานะ <b>' + esc(s.draft.wouldBe) + '</b> และล็อกคำตอบทันที</div></div>' +
        qs + extra +
        '<div class="ws-toolbar" style="position:sticky;bottom:12px"><span class="spacer"></span><button class="btn btn-gold" id="gDraftSubmit">' + icon('send') + ' ส่งแทนจากฉบับร่าง</button></div>';
      $('#gDraftSubmit').onclick = async function () {
        if (!await UI.confirm('ส่งงานแทน ' + esc(s.name) + '?', 'ใช้คำตอบจากฉบับร่าง (' + s.draft.count + ' ข้อ) · เวลาส่ง = ' + UI.fmtDate(s.draft.savedAt) + ' · สถานะ ' + esc(s.draft.wouldBe) + '<br>ส่งแล้วนักเรียนจะแก้ไขไม่ได้ และฉบับร่างจะถูกลบจากชีต', 'ส่งแทน', 'btn-gold')) return;
        busy(this, true, 'กำลังส่ง...');
        try {
          var r = await API.call('submitFromDraft', { assignmentId: d.assignment.id, studentId: s.id });
          UI.toast('ส่งแทน ' + s.name + ' แล้ว (' + r.status + ')', 'ok');
          G.data = await API.call('submissions', { assignmentId: G.asg, room: G.room });
          var again = gradeRows().findIndex(function (x) { return x.id === s.id; });
          G.idx = again; drawList(); drawDetail();
        } catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
      };
      return;
    }
    box.innerHTML = '<div class="row-between"><div><p class="eyebrow">เลขที่ ' + esc(s.no) + ' · ' + esc(s.id) + '</p><h3 style="margin:0">' + esc(s.name) + '</h3>' +
      '<p class="small muted">ส่งเมื่อ ' + UI.fmtDate(s.submittedAt) + ' · ' + esc(s.status) + (s.note ? ' · ' + esc(s.note) : '') + '</p></div>' +
      '<div class="row"><button class="btn btn-sm" id="gPrev">‹</button><button class="btn btn-sm" id="gNext">›</button></div></div>' +
      '<div style="margin:12px 0">' + qs + extra + '</div>' +
      '<div class="ws-toolbar" style="position:sticky;bottom:12px"><span>อัตโนมัติ <b>' + s.auto + '</b></span>' +
      '<label class="row">คะแนนรวมที่ให้ <input class="input" type="number" step="0.5" min="0" max="' + d.assignment.full + '" id="gScore" style="width:100px;min-height:40px" value="' + (s.teacher !== null ? s.teacher : s.auto) + '"> / ' + d.assignment.full + '</label>' +
      '<span class="spacer"></span><button class="btn btn-sm btn-danger" id="gReopen">ให้ส่งใหม่</button><button class="btn btn-gold" id="gSave">' + icon('check') + ' บันทึก & ถัดไป</button></div>';
    $('#gPrev').onclick = function () { if (G.idx > 0) { G.idx--; drawList(); drawDetail(); } };
    $('#gNext').onclick = function () { if (G.idx < rows.length - 1) { G.idx++; drawList(); drawDetail(); } };
    $('#gScore').focus(); $('#gScore').select();
    $('#gScore').onkeydown = function (e) { if (e.key === 'Enter') $('#gSave').click(); };
    $('#gSave').onclick = async function () {
      var val = $('#gScore').value;
      busy(this, true, 'บันทึก...');
      try {
        var r = await API.call('setScore', { assignmentId: d.assignment.id, studentId: s.id, score: val });
        s.teacher = r.teacher;
        UI.toast('บันทึกคะแนน ' + s.name + ' แล้ว', 'ok');
        var next = rows.findIndex(function (x, i) { return i > G.idx && x.submitted && x.teacher === null; });
        if (next >= 0) G.idx = next;
        drawList(); drawDetail();
      } catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
    };
    $('#gReopen').onclick = async function () {
      if (!await UI.confirm('ให้ ' + esc(s.name) + ' ส่งใหม่?', 'ระบบจะ<b>ลบงานที่ส่งแล้วและคะแนน</b>ของนักเรียนคนนี้สำหรับใบงานนี้ เพื่อปลดล็อกให้ทำใหม่ — ย้อนกลับไม่ได้', 'ลบและให้ส่งใหม่', 'btn-danger')) return;
      try {
        await API.call('allowResubmit', { assignmentId: d.assignment.id, studentId: s.id });
        UI.toast('ปลดล็อกแล้ว นักเรียนส่งใหม่ได้', 'ok');
        G.data = await API.call('submissions', { assignmentId: G.asg, room: G.room });
        G.idx = -1; drawList(); $('#gDetail').innerHTML = '<div class="empty">' + icon('edit') + '<p>เลือกนักเรียนเพื่อตรวจ</p></div>';
      } catch (e) { UI.toast(e.message, 'err'); }
    };
  }

  /* ============================ นักเรียน / LINE ============================ */

  async function tabStudents(pane) {
    pane.innerHTML = '<div class="card"><div class="form-grid" style="margin-bottom:14px"><label class="field"><span>ห้อง</span>' + roomSelect('sRoom', S.room, true) + '</label>' +
      '<label class="field"><span>ค้นหา (ชื่อ/เลขประจำตัว)</span><input class="input" id="sQ" placeholder="พิมพ์เพื่อค้นหา"></label></div><div id="sBody"></div>' +
      '<p class="small muted" style="margin-top:10px">เพิ่ม/แก้ไขรายชื่อนักเรียนได้ที่แท็บ 1_Students ใน Google Sheets โดยตรง (ระบบล้างแคชให้อัตโนมัติ)</p></div>';
    var t;
    async function load() {
      try {
        var list = await API.call('students', { room: $('#sRoom').value, q: $('#sQ').value });
        if (!$('#sBody')) return;
        $('#sBody').innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>เลขประจำตัว</th><th>ชื่อ-นามสกุล</th><th>LINE</th><th></th></tr></thead><tbody>' +
          list.map(function (s) {
            return '<tr><td>' + esc(s.room) + '</td><td>' + esc(s.no) + '</td><td>' + esc(s.id) + '</td><td>' + esc(s.name) + '</td>' +
              '<td>' + (s.bound ? '<span class="chip done">ผูกแล้ว</span>' : '<span class="chip todo">ยังไม่ผูก</span>') + '</td>' +
              '<td>' + (s.bound ? '<button class="btn btn-sm btn-danger" data-reset="' + esc(s.id) + '" data-name="' + esc(s.name) + '">รีเซ็ต LINE</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div><p class="small muted">' + list.length + ' คน</p>';
      } catch (e) { $('#sBody').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
    }
    $('#sRoom').onchange = load;
    $('#sQ').oninput = function () { clearTimeout(t); t = setTimeout(load, 350); };
    $('#sBody').onclick = async function (e) {
      var b = e.target.closest('[data-reset]');
      if (!b) return;
      if (!await UI.confirm('รีเซ็ตการผูก LINE?', esc(b.dataset.name) + ' จะต้องกรอกเลขประจำตัวใหม่อีกครั้ง (ใช้เมื่อนักเรียนเปลี่ยนเครื่อง/บัญชี LINE หรือผูกผิดคน)', 'รีเซ็ต', 'btn-danger')) return;
      try { await API.call('resetLine', { studentId: b.dataset.reset }); UI.toast('รีเซ็ตแล้ว', 'ok'); load(); } catch (x) { UI.toast(x.message, 'err'); }
    };
    load();
  }

  if (CFG.MOCK) document.body.insertAdjacentHTML('beforeend', '<div class="mock-banner">โหมดทดลอง (ข้อมูลจำลอง)</div>');
  boot();
})();
