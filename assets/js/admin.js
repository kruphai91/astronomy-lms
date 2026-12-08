/**
 * admin.js — หลังบ้านครู (Mission Control)
 * แท็บ: ภาพรวมคะแนน · เช็คชื่อ · ใบงาน/กำหนดส่ง · ตรวจงาน · นักเรียน · ภาคเรียน
 * แถบ "รายวิชา" ด้านบนเลือกภาคเรียน (ดาราศาสตร์ 1 / 2) — ทุกแท็บแสดงเฉพาะข้อมูลของเทอมที่เลือก
 */
(function () {
  'use strict';
  var CFG = window.LMS_CONFIG;
  var icon = UI.icon, esc = UI.esc;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var main = $('#main');
  var S = { init: null, tab: 'overview', room: null, term: '', grade: { asg: '', room: null, data: null, idx: -1 }, poll: null, timer: null };

  var TABS = [
    ['overview', 'trophy', 'ภาพรวมคะแนน'], ['checkin', 'checkin', 'เช็คชื่อ'],
    ['assign', 'book', 'ใบงาน & กำหนดส่ง'], ['grade', 'edit', 'ตรวจงาน'], ['students', 'users', 'นักเรียน / LINE'],
    ['docs', 'telescope', 'เอกสาร'], ['terms', 'planet', 'ภาคเรียน']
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
      // room: null = ยังไม่เลือก → ห้องแรก · '' = ทุกห้อง
      if (S.room === null) S.room = (S.init.rooms[0] && S.init.rooms[0].room) || '';
      var terms = S.init.terms || [];
      if (!S.term) S.term = sessionStorage.getItem('astrolms-admin-term') || '';
      if (!terms.some(function (t) { return t.id === S.term; })) {
        var open = terms.filter(function (t) { return t.open; });
        S.term = (open[open.length - 1] || terms[0] || {}).id || '';
      }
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
    main.innerHTML = '<div class="view"><div class="adm-term" id="termBar"></div><div class="adm-tabs" id="tabs">' + TABS.map(function (t) {
      return '<button data-tab="' + t[0] + '">' + icon(t[1]) + t[2] + '</button>';
    }).join('') + '</div><div id="pane"></div></div>';
    $('#tabs').onclick = function (e) { var b = e.target.closest('[data-tab]'); if (b) switchTab(b.dataset.tab); };
    renderTermBar();
    switchTab(S.tab);
  }

  /* ============================ ภาคเรียน (เลือก/ตั้งค่า) ============================ */

  var CAT_LIST = [['pre', 'ก่อนกลางภาค'], ['mid', 'สอบกลางภาค'], ['post', 'หลังกลางภาค'], ['final', 'สอบปลายภาค'], ['trait', 'จิตพิสัย/คุณลักษณะ'], ['bonus', 'คะแนนพิเศษ']];
  function catName(k) { for (var i = 0; i < CAT_LIST.length; i++) if (CAT_LIST[i][0] === k) return CAT_LIST[i][1]; return k || ''; }

  function curTerm() { return (S.init.terms || []).filter(function (t) { return t.id === S.term; })[0] || null; }
  function termAsgs() { return S.init.assignments.filter(function (a) { return !S.term || a.term === S.term; }); }

  function renderTermBar() {
    var terms = S.init.terms || [];
    $('#termBar').innerHTML = '<span class="muted small">รายวิชา</span>' + terms.map(function (t) {
      return '<button type="button" class="term-pill' + (t.id === S.term ? ' active' : '') + '" data-term="' + esc(t.id) + '">' +
        '<b>' + esc(t.name) + '</b><small>' + esc(t.sub || t.id) + ' · ' + (t.open ? '<span style="color:var(--ok)">เปิดให้นักเรียน</span>' : '<span style="color:var(--late)">ปิดอยู่</span>') + '</small></button>';
    }).join('');
    $('#termBar').onclick = function (e) {
      var b = e.target.closest('[data-term]');
      if (!b || b.dataset.term === S.term) return;
      S.term = b.dataset.term;
      sessionStorage.setItem('astrolms-admin-term', S.term);
      S.grade.asg = ''; S.grade.data = null;
      renderTermBar();
      switchTab(S.tab === 'terms' ? 'terms' : S.tab);
    };
  }

  /* ============================ เอกสารประกอบการสอน ============================ */
  var MAT_TYPE = { pdf: ['book', 'PDF ดาวน์โหลด'], slides: ['telescope', 'สไลด์ (โต้ตอบ/อนิเมชัน)'], video: ['rocket', 'คลิปวิดีโอ'], link: ['constellation', 'ลิงก์อื่น ๆ'] };
  var MAT_HELP = {
    pdf: 'Google Drive: อัปโหลด PDF → คลิกขวา → แชร์ → "ทุกคนที่มีลิงก์" ดูได้ → คัดลอกลิงก์',
    slides: 'PowerPoint บนเว็บ (OneDrive/Microsoft 365): เปิดไฟล์ → แชร์ → ฝัง (Embed) → คัดลอกโค้ดฝังทั้งหมดมาวาง · หรือ Google Slides: ไฟล์ → แชร์ → เผยแพร่ไปยังเว็บ → คัดลอกลิงก์',
    video: 'YouTube: ตั้งเป็น "ไม่เป็นสาธารณะ" → แชร์ → คัดลอกลิงก์ (ลิงก์เพลย์ลิสต์ได้ด้วย = รวมทุกคลิปในเพลย์ลิสต์) · หรือ Google Drive',
    link: 'ลิงก์เว็บไซต์ใดก็ได้ เช่น แบบจำลอง NASA, Stellarium Web'
  };
  async function tabDocs(pane) {
    pane.innerHTML = '<div class="card"><div class="empty"><span class="spinner"></span></div></div>';
    var list;
    try { list = await API.call('adminMaterials', { term: S.term }); } catch (e) { pane.innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; return; }
    var plan = (curTerm() || {}).lessons || [], lessons = plan.slice();
    list.forEach(function (m) { if (lessons.indexOf(m.lesson) < 0) lessons.push(m.lesson); });
    pane.innerHTML = '<div class="card"><div class="row-between" style="margin-bottom:12px"><h3 style="margin:0">เอกสาร ' + esc((curTerm() || {}).name || '') + ' (' + list.length + ')</h3>' +
      '<button class="btn btn-primary btn-sm" id="newMat">' + icon('plus') + ' เพิ่มเอกสาร</button></div>' +
      '<p class="small muted">ไฟล์จริงเก็บใน Google Drive / OneDrive / YouTube — ที่นี่เก็บแค่ลิงก์ · นักเรียนเห็นเฉพาะรายการที่ "แสดง" ของรายวิชาที่เปิดอยู่ · ห้ามใส่ไฟล์เฉลย</p>' +
      '<div id="matList">' +
      (list.length ? lessons.filter(function (l) { return list.some(function (m) { return m.lesson === l; }); }).map(function (l) {
        return '<h4 class="mat-lesson">' + esc(l || 'ไม่ระบุบท') + '</h4><div class="tbl-wrap"><table class="tbl"><tbody>' +
          list.filter(function (m) { return m.lesson === l; }).map(function (m) {
            var t = MAT_TYPE[m.type] || MAT_TYPE.link;
            return '<tr' + (m.show ? '' : ' class="muted"') + '><td style="width:44px">' + icon(t[0]) + '</td><td><b>' + esc(m.title) + '</b><br><small class="muted">' + t[1] + (m.desc ? ' · ' + esc(m.desc) : '') + '</small></td>' +
              '<td class="num" style="white-space:nowrap">' + (m.show ? '<span class="chip plain done">แสดง</span>' : '<span class="chip plain todo">ซ่อน</span>') + '</td>' +
              '<td class="num" style="white-space:nowrap"><button class="btn btn-sm btn-ghost" data-toggle="' + esc(m.id) + '">' + (m.show ? 'ซ่อน' : 'แสดง') + '</button>' +
              '<button class="btn btn-sm btn-ghost" data-medit="' + esc(m.id) + '">' + icon('edit') + ' แก้ไข</button></td></tr>';
          }).join('') + '</tbody></table></div>';
      }).join('') : '<div class="empty">' + icon('telescope') + '<p>ยังไม่มีเอกสารในรายวิชานี้ — กด "เพิ่มเอกสาร"</p></div>') + '</div></div>' +
      '<div id="matForm"></div>';
    $('#newMat').onclick = function () { matForm(null, lessons); };
    $('#matList').onclick = async function (e) {
      var b = e.target.closest('[data-medit],[data-toggle]');
      if (!b) return;
      var m = list.filter(function (x) { return x.id === (b.dataset.medit || b.dataset.toggle); })[0];
      if (b.dataset.medit) return matForm(m, lessons);
      busy(b, true, '...');
      try { await API.call('saveMaterial', { id: m.id, title: m.title, url: m.url, show: !m.show }); UI.toast(m.show ? 'ซ่อนแล้ว' : 'แสดงให้นักเรียนแล้ว', 'ok'); switchTab('docs'); }
      catch (x) { UI.toast(x.message, 'err'); busy(b, false); }
    };
  }

  function matForm(m, lessons) {
    var isNew = !m;
    m = m || { id: '', term: S.term, lesson: lessons[0] || '', title: '', type: 'pdf', url: '', desc: '', show: true, order: '' };
    var box = $('#matForm');
    box.innerHTML = '<div class="card" style="margin-top:16px;border-color:rgba(56,189,248,.45)"><div class="card-title">' + icon(isNew ? 'plus' : 'edit') + '<h3>' + (isNew ? 'เพิ่มเอกสาร' : 'แก้ไขเอกสาร') + '</h3></div>' +
      '<div class="grid grid-2">' +
      '<label class="field"><span>รายวิชา</span><select class="input" id="mTerm">' + (S.init.terms || []).map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (t.id === m.term ? ' selected' : '') + '>' + esc(t.name + (t.sub ? ' · ' + t.sub : '')) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>บทเรียน</span><input class="input" id="mLesson" list="mLessons" value="' + esc(m.lesson) + '"><datalist id="mLessons">' +
        lessons.map(function (l) { return '<option value="' + esc(l) + '">'; }).join('') + '</datalist></label>' +
      '<label class="field"><span>ประเภท</span><select class="input" id="mType">' + Object.keys(MAT_TYPE).map(function (k) {
        return '<option value="' + k + '"' + (k === m.type ? ' selected' : '') + '>' + MAT_TYPE[k][1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>ชื่อเอกสาร</span><input class="input" id="mTitle" value="' + esc(m.title) + '" placeholder="เอกสารประกอบการสอน ระบบสุริยะ"></label></div>' +
      '<label class="field"><span>ลิงก์ไฟล์ หรือโค้ดฝัง (Embed)</span><textarea class="input" id="mUrl" rows="2" placeholder="https://drive.google.com/file/d/...">' + esc(m.url) + '</textarea>' +
        '<small class="muted" id="mHelp"></small></label>' +
      '<div class="grid grid-2"><label class="field"><span>รายละเอียด (ไม่ใส่ก็ได้)</span><input class="input" id="mDesc" value="' + esc(m.desc) + '" placeholder="27 หน้า · อ่านก่อนเรียนคาบที่ 1"></label>' +
      '<label class="field"><span>ลำดับ (น้อยขึ้นก่อน)</span><input class="input" type="number" id="mOrder" value="' + esc(m.order) + '" placeholder="อัตโนมัติ"></label></div>' +
      '<label class="field switch"><input type="checkbox" id="mShow"' + (m.show ? ' checked' : '') + '><span style="margin:0">แสดงให้นักเรียน</span></label>' +
      '<div id="mPrev" class="mat-prev"></div>' +
      '<div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px"><button class="btn btn-ghost" id="mCancel">ยกเลิก</button>' +
        (isNew ? '' : '<button class="btn btn-danger btn-sm" id="mDel">' + icon('x') + ' ลบ</button>') +
        '<span class="spacer"></span><button class="btn" id="mTest">' + icon('telescope') + ' ทดลองเปิด</button>' +
        '<button class="btn btn-primary" id="mSave">' + icon('save') + ' บันทึก</button></div></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var help = function () { $('#mHelp').textContent = MAT_HELP[$('#mType').value]; };
    $('#mType').onchange = help; help();
    // วางลิงก์ YouTube → ดึงชื่อคลิป/เพลย์ลิสต์ให้ และเตือนถ้าเป็น "ส่วนตัว"
    $('#mUrl').addEventListener('change', async function () {
      var u = url();
      if (!/youtube\.com|youtu\.be/.test(u)) return;
      if ($('#mType').value === 'pdf') { $('#mType').value = 'video'; help(); }
      $('#mHelp').textContent = 'กำลังตรวจลิงก์ YouTube...';
      var info = await API.call('ytInfo', { url: u }).catch(function () { return { ok: false, reason: 'offline' }; });
      if (info.ok) {
        if (!$('#mTitle').value.trim()) $('#mTitle').value = info.title;
        $('#mHelp').innerHTML = '<span style="color:var(--ok)">✓ ใช้ได้: ' + esc(info.title) + '</span>';
      } else if (info.reason === 'offline') help();
      else $('#mHelp').innerHTML = '<span style="color:var(--over)">✗ ' + esc(info.message || 'ตรวจลิงก์ไม่ได้') + '</span>';
    });
    var url = function () {
      var v = $('#mUrl').value.trim(), f = v.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
      return f ? f[1].replace(/&amp;/g, '&') : v;
    };
    $('#mTest').onclick = function () {
      var md = UI.media(url());
      if (!md.url) return UI.toast('วางลิงก์ก่อน', 'err');
      $('#mPrev').innerHTML = (md.embeddable ? '' : '<div class="alert warn" style="margin-bottom:8px">' + icon('alert') + '<div>ลิงก์นี้เป็นลิงก์แชร์ธรรมดา เปิดในหน้าเว็บไม่ได้ — ใช้เมนู "ฝัง (Embed)" ของ OneDrive/PowerPoint แล้วคัดลอกโค้ดมาวาง</div></div>') +
        (md.video ? '<video src="' + esc(md.video) + '" controls playsinline></video>' : '<div class="mat-prev-frame"><iframe src="' + esc(md.embed) + '" allow="autoplay; fullscreen" allowfullscreen></iframe></div>') +
        '<p class="small muted">ถ้าตรงนี้ขึ้น "ต้องขอสิทธิ์" หรือว่างเปล่า แปลว่ายังไม่ได้แชร์ไฟล์เป็น "ทุกคนที่มีลิงก์"</p>';
    };
    $('#mCancel').onclick = function () { box.innerHTML = ''; };
    $('#mSave').onclick = async function () {
      var payload = { id: m.id, term: $('#mTerm').value, lesson: $('#mLesson').value.trim(), type: $('#mType').value, title: $('#mTitle').value.trim(),
        url: url(), desc: $('#mDesc').value.trim(), order: $('#mOrder').value, show: $('#mShow').checked };
      if (!payload.title || !payload.url) return UI.toast('ใส่ชื่อเอกสารและลิงก์ให้ครบ', 'err');
      busy(this, true, 'บันทึก...');
      try { await API.call('saveMaterial', payload); UI.toast('บันทึกเอกสารแล้ว', 'ok'); switchTab('docs'); }
      catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
    };
    if ($('#mDel')) $('#mDel').onclick = async function () {
      if (!await UI.confirm('ลบ "' + esc(m.title) + '" ?', 'เอาออกจากหน้าเว็บทันที · ไฟล์ใน Google Drive/OneDrive ไม่ถูกลบ (ลบเองได้ถ้าไม่ใช้แล้ว)', 'ลบ', 'btn-danger')) return;
      busy(this, true, 'กำลังลบ...');
      try { await API.call('deleteMaterial', { id: m.id }); UI.toast('ลบแล้ว', 'ok'); switchTab('docs'); }
      catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
    };
  }

  async function tabTerms(pane) {
    var terms = S.init.terms || [];
    pane.innerHTML = '<div class="card"><div class="card-title">' + icon('planet') + '<h3>ภาคเรียน / รายวิชา</h3></div>' +
      '<p class="small muted">เปิดสวิตช์ = นักเรียนเห็นแท็บรายวิชานั้นและทำใบงานได้ · ปิด = นักเรียนเห็นเป็นรูปกุญแจ (ข้อมูลคะแนนยังอยู่ครบ) · บทเรียนพิมพ์บรรทัดละ 1 บท ใช้เรียงลำดับและเป็นตัวเลือกตอนเพิ่มใบงาน</p>' +
      '<p class="small muted">สัดส่วนคะแนน: ระบบรวมคะแนนใบงาน/คะแนนสอบในแต่ละหมวด แล้วย่อ-ขยายเป็นสัดส่วนที่ตั้ง (เช่น ใบงานก่อนกลางภาคได้ 80 จาก 100 → 24 จาก 30) · เมื่อตั้งสัดส่วน คะแนนเช็คชื่อไม่นำมาคิด แต่ใช้พิจารณาคนที่คะแนนลงท้าย 4/9</p>' +
      '<div id="termList">' + terms.map(termRowHTML).join('') + '</div>' +
      '<button class="btn btn-sm" id="addTerm" style="margin-top:10px">' + icon('plus') + ' เพิ่มรายวิชา/ภาคเรียน</button></div>' +
      '<div class="card" style="margin-top:16px"><div class="card-title">' + icon('rocket') + '<h3>เลื่อนชั้นนักเรียน</h3></div>' +
      '<p class="small muted">เปลี่ยนชั้นของนักเรียนทุกคนในแท็บ 1_Students เช่น ม.5/1 → ม.6/1 (เลขห้องเดิม) · บัญชี LINE คะแนน และการเช็คชื่อของเทอมก่อนยังอยู่ครบ ระบบจับคู่ห้องจากเลขห้อง</p>' +
      '<div class="row" style="flex-wrap:wrap;gap:10px"><label class="field" style="margin:0"><span>จากระดับชั้น</span><input class="input" id="pFrom" value="ม.5" style="width:110px"></label>' +
      '<span style="margin-top:22px">→</span><label class="field" style="margin:0"><span>เป็น</span><input class="input" id="pTo" value="ม.6" style="width:110px"></label>' +
      '<button class="btn btn-gold" id="promoteBtn" style="margin-top:22px">' + icon('rocket') + ' เลื่อนชั้น</button></div></div>';
    function termRowHTML(t) {
      return '<div class="term-row" data-id="' + esc(t.id) + '">' +
        '<div><div class="mono" style="color:var(--gold)">' + esc(t.id) + '</div></div>' +
        '<div class="stack" style="gap:6px"><input class="input" data-f="name" value="' + esc(t.name) + '" placeholder="ชื่อรายวิชา เช่น ดาราศาสตร์ 1">' +
        '<input class="input" data-f="sub" value="' + esc(t.sub) + '" placeholder="ชั้น/ภาคเรียน เช่น ม.5 ภาคเรียนที่ 2"></div>' +
        '<div class="stack" style="gap:6px"><textarea class="input" data-f="lessons" rows="3" placeholder="บทที่ 1 ...">' + esc((t.lessons || []).join('\n')) + '</textarea>' +
        '<div class="weights"><span class="small muted">สัดส่วนคะแนน</span>' + [['pre', 'ก่อนกลาง'], ['mid', 'กลางภาค'], ['post', 'หลังกลาง'], ['final', 'ปลายภาค']].map(function (c) {
          return '<label><small>' + c[1] + '</small><input class="input" type="number" min="0" step="1" data-w="' + c[0] + '" value="' + (t.weights ? t.weights[c[0]] : '') + '"></label>';
        }).join('') + '<span class="small muted" data-wsum></span></div></div>' +
        '<div class="stack" style="gap:8px;align-items:flex-end"><label class="field switch" style="margin:0"><input type="checkbox" data-f="open"' + (t.open ? ' checked' : '') + '><span style="margin:0">เปิดให้นักเรียน</span></label>' +
        '<button class="btn btn-sm btn-primary" data-save>' + icon('save') + ' บันทึก</button></div></div>';
    }
    async function save(row, onlyOpen) {
      var payload = { id: row.dataset.id, open: $('[data-f=open]', row).checked };
      if (!onlyOpen) {
        payload.name = $('[data-f=name]', row).value.trim();
        payload.sub = $('[data-f=sub]', row).value.trim();
        payload.lessons = $('[data-f=lessons]', row).value.split('\n');
        var w = {}, any = false;
        $$('[data-w]', row).forEach(function (inp) { w[inp.dataset.w] = +inp.value || 0; if (+inp.value) any = true; });
        payload.weights = any ? w : '';
      }
      var r = await API.call('saveTerm', payload);
      S.init.terms = r.terms;
      renderTermBar();
      return r;
    }
    function wsum(row) {
      var sum = 0;
      $$('[data-w]', row).forEach(function (inp) { sum += +inp.value || 0; });
      var el = $('[data-wsum]', row);
      el.innerHTML = sum ? 'รวม ' + sum + (sum === 100 ? ' ✓' : ' <span style="color:var(--late)">(ควรรวมเป็น 100)</span>') : 'ไม่ตั้ง = บวกคะแนนตรง ๆ + เช็คชื่อ 10';
    }
    $$('#termList .term-row').forEach(wsum);
    $('#termList').oninput = function (e) { if (e.target.dataset.w) wsum(e.target.closest('.term-row')); };
    $('#termList').onchange = async function (e) {
      if (e.target.dataset.f !== 'open') return;
      var row = e.target.closest('.term-row');
      try { await save(row, true); UI.toast(e.target.checked ? 'เปิดภาคเรียนให้นักเรียนแล้ว' : 'ปิดภาคเรียนแล้ว', 'ok'); }
      catch (x) { e.target.checked = !e.target.checked; UI.toast(x.message, 'err'); }
    };
    $('#termList').onclick = async function (e) {
      var b = e.target.closest('[data-save]');
      if (!b) return;
      busy(b, true, 'บันทึก...');
      try { await save(b.closest('.term-row')); UI.toast('บันทึกแล้ว', 'ok'); } catch (x) { UI.toast(x.message, 'err'); }
      busy(b, false);
    };
    $('#addTerm').onclick = async function () {
      var n = terms.length + 1, id = 'A' + n;
      while (terms.some(function (t) { return t.id === id; })) id = 'A' + (++n);
      try { await API.call('saveTerm', { id: id, name: 'รายวิชาใหม่', sub: '', lessons: [], open: false }); await loadInit(); renderTermBar(); switchTab('terms'); }
      catch (x) { UI.toast(x.message, 'err'); }
    };
    $('#promoteBtn').onclick = async function () {
      var from = $('#pFrom').value.trim(), to = $('#pTo').value.trim();
      if (!from || !to) return UI.toast('กรอกระดับชั้นให้ครบ', 'err');
      if (!await UI.confirm('เลื่อนชั้น ' + from + ' → ' + to + ' ?', 'นักเรียนทุกคนที่อยู่ ' + from + '/… จะเปลี่ยนเป็น ' + to + '/… (เลขห้องเดิม) · ทำครั้งเดียวตอนขึ้นปีการศึกษาใหม่', 'เลื่อนชั้น', 'btn-gold')) return;
      busy(this, true, 'กำลังเลื่อนชั้น...');
      try {
        var r = await API.call('promote', { from: from, to: to });
        UI.toast('เลื่อนชั้นแล้ว ' + r.changed + ' คน', 'ok');
        S.room = null; await loadInit();
      } catch (x) { UI.toast(x.message, 'err'); }
      busy(this, false);
    };
  }

  function switchTab(t) {
    S.tab = t;
    clearInterval(S.poll); clearInterval(S.timer);
    $$('#tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    var pane = $('#pane');
    pane.innerHTML = UI.loadingHTML('กำลังโหลด...');
    ({ overview: tabOverview, checkin: tabCheckin, assign: tabAssign, grade: tabGrade, students: tabStudents, docs: tabDocs, terms: tabTerms })[t](pane);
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
    pane.innerHTML = '<div class="card"><div class="row-between" style="margin-bottom:14px"><div class="row">' + roomSelect('ovRoom', S.room, true) + '</div>' +
      '<div class="row"><button class="btn btn-sm" id="csvBtn">' + icon('download') + ' CSV</button>' +
      '<button class="btn btn-sm btn-gold" id="rebuildBtn">' + icon('refresh') + ' คำนวณ 6_Master_Scores</button></div></div>' +
      '<div id="ovBody">' + UI.loadingHTML('กำลังรวมคะแนน...') + '</div></div>';
    var rows = [];
    async function load() {
      S.room = $('#ovRoom').value;
      try {
        rows = await API.call('classReport', { room: S.room, term: S.term });
        if (!$('#ovBody')) return; // ครูเปลี่ยนแท็บไปแล้ว
        var g = {};
        rows.forEach(function (r) { g[r.grade] = (g[r.grade] || 0) + 1; });
        var gradeOrder = ['4', '3.5', '3', '2.5', '2', '1.5', '1', '0', 'ร'];
        var W = rows.length && rows[0].weighted;
        var wc = W ? rows[0].cats.filter(function (c) { return c.weight; }) : [];
        var hasBonus = rows.some(function (r) { return r.bonus; });
        var traitCols = [];
        rows.forEach(function (r) { (r.traits || []).forEach(function (t) { if (!traitCols.some(function (x) { return x.id === t.id; })) traitCols.push(t); }); });
        var near = rows.filter(function (r) { return r.nearBoundary; }).length;
        var cell = function (v) { return '<td class="num">' + v + '</td>'; };
        $('#ovBody').innerHTML =
          '<div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:14px">' + gradeOrder.filter(function (k) { return g[k]; }).map(function (k) {
            return '<span class="chip plain ' + (k === 'ร' || k === '0' ? 'overdue' : 'todo') + '">เกรด ' + k + ' : ' + g[k] + ' คน</span>';
          }).join('') + '<span class="chip plain review">ผูก LINE แล้ว ' + rows.filter(function (r) { return r.bound; }).length + '/' + rows.length + '</span>' +
          (W && near ? '<span class="chip plain near">คะแนนลงท้าย 4/9 : ' + near + ' คน</span>' : '') + '</div>' +
          (W ? '<p class="small muted" style="margin:-4px 0 12px">สัดส่วน ' + wc.map(function (c) { return esc(c.label) + ' ' + c.weight; }).join(' · ') +
            ' · ป้าย <span class="chip plain near" style="padding:1px 8px">4/9</span> = ขาดอีก 1 คะแนนจะขึ้นเกรดถัดไป ใช้การเข้าเรียนประกอบการพิจารณา (เพิ่มคะแนนได้ด้วยรายการหมวด "คะแนนพิเศษ")</p>' : '') +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + (S.room ? '' : '<th>ห้อง</th>') + '<th>เลขที่</th><th>เลขประจำตัว</th><th>ชื่อ-นามสกุล</th>' +
          (W ? '<th class="num">เข้าเรียน</th><th class="num">ส่งงาน</th>' + wc.map(function (c) { return '<th class="num">' + esc(c.label) + '<br><small>(' + c.weight + ')</small></th>'; }).join('') +
              (hasBonus ? '<th class="num">พิเศษ</th>' : '') + '<th class="num">รวม</th>' + traitCols.map(function (t) { return '<th class="num">' + esc(t.title) + '<br><small>(ไม่คิดเกรด)</small></th>'; }).join('')
             : '<th class="num">เช็คชื่อ</th><th class="num">ส่งงาน</th><th class="num">ค้างบังคับ</th><th class="num">คะแนนรวม</th><th class="num">ร้อยละ</th>') +
          '<th class="num">เกรด</th></tr></thead><tbody>' +
          rows.map(function (r) {
            var sent = (r.counts.done + r.counts.late) + '/' + r.counts.all + (r.counts.late ? ' <span class="small" style="color:var(--late)">(ช้า ' + r.counts.late + ')</span>' : '') +
              (r.missing ? ' <span class="small" style="color:var(--over)">ค้าง ' + r.missing + '</span>' : '');
            var head = '<tr>' + (S.room ? '' : '<td>' + esc(r.room) + '</td>') + '<td>' + esc(r.no) + '</td><td>' + esc(r.id) + (r.bound ? '' : ' <span class="small muted">(ยังไม่ผูก)</span>') + '</td><td>' + esc(r.name) + '</td>';
            var gradeCell = '<td class="num"><b style="color:' + (r.grade === 'ร' ? 'var(--over)' : 'var(--gold)') + '">' + r.grade + '</b></td></tr>';
            if (W) {
              return head + cell(r.attendance.percent.toFixed(0) + '% <span class="small muted">' + r.attendance.attended + '/' + r.attendance.issued + '</span>') + cell(sent) +
                r.cats.filter(function (c) { return c.weight; }).map(function (c) { return cell(c.active ? c.score : '<span class="muted">-</span>'); }).join('') +
                (hasBonus ? cell(r.bonus ? '+' + r.bonus : '') : '') +
                cell('<b>' + r.totalRounded + '</b>' + (r.max < 100 ? '<span class="small muted">/' + r.max + '</span>' : '') +
                  (r.total !== r.totalRounded ? ' <small class="muted">(' + r.total + ')</small>' : '') + (r.nearBoundary ? ' <span class="chip plain near" style="padding:1px 8px">4/9</span>' : '')) +
                traitCols.map(function (t) { var x = (r.traits || []).filter(function (y) { return y.id === t.id; })[0]; return cell(x && x.score !== null ? x.score : '-'); }).join('') + gradeCell;
            }
            return head + cell(r.attendance.attended + '/' + r.attendance.issued) + cell(sent.replace(/ <span class="small" style="color:var\(--over\)">.*<\/span>$/, '')) +
              '<td class="num" style="color:' + (r.missing ? 'var(--over)' : 'inherit') + '">' + r.missing + '</td>' +
              cell(r.total + '/' + r.max) + cell('<b>' + r.percentRounded + '</b> <small class="muted">(' + r.percent.toFixed(2) + ')</small>') + gradeCell;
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
      var W = rows.length && rows[0].weighted;
      var wc = W ? rows[0].cats.filter(function (c) { return c.weight; }) : [];
      var head = ['เลขที่', 'เลขประจำตัว', 'ชื่อ-นามสกุล', 'ชั้น/ห้อง', 'มาเรียน', 'คาบทั้งหมด']
        .concat(W ? ['เข้าเรียน (%)'].concat(wc.map(function (c) { return c.label + ' (' + c.weight + ')'; })).concat(['คะแนนพิเศษ']) : ['คะแนนเช็คชื่อ'])
        .concat(['คะแนนรวม', 'คะแนนรวม (ปัด)', 'คะแนนเต็ม', 'ร้อยละ', 'ร้อยละ (ปัด)', 'งานบังคับค้าง', 'เกรด']).concat(W ? ['ลงท้าย 4/9'] : []);
      var lines = [head].concat(rows.map(function (r) {
        return [r.no, r.id, r.name, r.room, r.attendance.attended, r.attendance.issued]
          .concat(W ? [r.attendance.percent].concat(r.cats.filter(function (c) { return c.weight; }).map(function (c) { return c.active ? c.score : ''; })).concat([r.bonus || '']) : [r.attendance.score])
          .concat([r.total, r.totalRounded, r.max, r.percent, r.percentRounded, r.missing, r.grade]).concat(W ? [r.nearBoundary ? 'ใช่' : ''] : []);
      })).map(function (a) { return a.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); });
      var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'คะแนน-' + ((curTerm() || {}).name || '') + '-' + (S.room || 'ทุกห้อง').replace(/\//g, '-') + '.csv';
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
      '<p class="small muted" style="margin-top:-6px">นับคาบให้รายวิชา <b style="color:var(--nebula)">' + esc((curTerm() || {}).name || '') + '</b> (เปลี่ยนได้ที่แถบรายวิชาด้านบน)</p>' +
      '<div class="form-grid"><label class="field"><span>ห้อง</span>' + roomSelect('ciRoom', S.room || ((S.init.rooms[0] || {}).room)) + '</label>' +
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
        var r = await API.call('genCode', { room: $('#ciRoom').value, period: period, minutes: $('#ciMin').value, term: S.term });
        showLive(r.code, r.expire, r.room);
        loadList();
      } catch (e) { UI.toast(e.message, 'err'); }
      busy(this, false);
    };
    async function loadList() {
      try {
        var list = await API.call('codes', { room: $('#ciRoom').value, limit: 30, term: S.term });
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
    var list = termAsgs();
    var plan = (curTerm() || {}).lessons || [];
    var co = CAT_LIST.map(function (c) { return c[0]; });
    list = list.slice().sort(function (a, b) {
      var c = co.indexOf(a.cat) - co.indexOf(b.cat);
      if (c) return c;
      var x = plan.indexOf(a.lesson), y = plan.indexOf(b.lesson);
      return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
    });
    pane.innerHTML = '<div class="card"><div class="row-between" style="margin-bottom:12px"><h3 style="margin:0">ใบงาน ' + esc((curTerm() || {}).name || '') + ' (' + list.length + ')</h3>' +
      '<button class="btn btn-sm btn-primary" id="newAsg">' + icon('plus') + ' เพิ่มใบงาน</button></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>รหัส</th><th>หมวด</th><th>บทเรียน</th><th>ชื่อใบงาน</th><th>ไฟล์</th><th class="num">เต็ม</th><th>บังคับ</th><th>กำหนดส่ง</th><th></th></tr></thead><tbody>' +
      list.map(function (a, i) {
        var dues = Object.keys(a.due || {}).map(function (k) { return '<div class="small"><b>' + esc(k === 'default' ? 'ทุกห้อง' : k) + '</b> ' + esc(a.due[k]) + '</div>'; }).join('') || '<span class="muted small">ทุกห้อง ไม่มีกำหนด</span>';
        return '<tr><td class="mono">' + esc(a.id) + '</td><td class="small">' + esc(catName(a.cat)) + '</td><td>' + esc(a.lesson) + '</td><td>' + esc(a.title) + (UI.parseVideos(a.videos).length ? ' <span class="chip plain review" title="มีวิดีโออธิบาย">▶ ' + UI.parseVideos(a.videos).length + '</span>' : '') + (a.complete ? ' <span class="chip done">คะแนนส่งงาน</span>' : a.manual ? ' <span class="chip review">มีอัตนัย</span>' : '') + '</td>' +
          '<td class="small muted">' + (a.offline ? '<span class="chip plain todo">คะแนนนอกระบบ</span>' : esc(a.file)) + '</td><td class="num">' + a.full + (a.keyTotal && a.keyTotal !== a.full && !a.complete ? '<br><small class="muted">แปลงจาก ' + a.keyTotal + '</small>' : '') + '</td><td>' + (a.required ? '<span class="badge-req">บังคับ</span>' : '-') + '</td><td>' + dues + '</td>' +
          '<td><button class="btn btn-sm" data-edit="' + i + '">' + icon('edit') + ' แก้ไข</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="small muted" style="margin-top:10px">เฉลยของแต่ละใบงานอยู่ในไฟล์ AnswerKeys.gs ฝั่ง Apps Script · ไฟล์ HTML อยู่ในโฟลเดอร์ worksheets/</p></div>' +
      '<div id="asgForm"></div>';
    $('#newAsg').onclick = function () { editAssignment(null); };
    pane.querySelector('tbody').onclick = function (e) { var b = e.target.closest('[data-edit]'); if (b) editAssignment(list[+b.dataset.edit]); };
  }

  function editAssignment(a) {
    var isNew = !a;
    a = a || { id: '', term: S.term, cat: 'pre', lesson: ((curTerm() || {}).lessons || [])[0] || '', title: '', file: '', full: 10, required: false, due: {} };
    var terms = S.init.terms || [];
    var allLessons = [];
    terms.forEach(function (t) { (t.lessons || []).forEach(function (l) { if (allLessons.indexOf(l) < 0) allLessons.push(l); }); });
    var rooms = S.init.rooms.map(function (r) { return r.room; });
    var due = a.due || {};
    var mode = !Object.keys(due).length ? 'all' : 'custom';
    var dueRow = function (key, label) {
      return '<label class="field"><span>' + esc(label) + '</span><input class="input" type="datetime-local" data-due="' + esc(key) + '" value="' + esc(toLocalInput(due[key])) + '"></label>';
    };
    $('#asgForm').innerHTML = '<div class="card" style="margin-top:16px"><h3>' + (isNew ? 'เพิ่มใบงานใหม่' : 'แก้ไขใบงาน ' + esc(a.id)) + '</h3>' +
      '<div class="form-grid"><label class="field"><span>รหัสใบงาน (a-z 0-9)</span><input class="input" id="fId" value="' + esc(a.id) + '"' + (isNew ? '' : ' readonly') + ' placeholder="ws03"></label>' +
      '<label class="field"><span>รายวิชา/ภาคเรียน</span><select class="input" id="fTerm">' + terms.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (t.id === (a.term || S.term) ? ' selected' : '') + '>' + esc(t.name + (t.sub ? ' · ' + t.sub : '')) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>หมวดคะแนน</span><select class="input" id="fCat">' + CAT_LIST.map(function (c) {
        return '<option value="' + c[0] + '"' + (c[0] === (a.cat || 'pre') ? ' selected' : '') + '>' + c[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>บทเรียน</span><input class="input" id="fLesson" list="lessonList" value="' + esc(a.lesson) + '" placeholder="บทที่ 3 ระบบสุริยะ">' +
      '<datalist id="lessonList">' + allLessons.map(function (l) { return '<option value="' + esc(l) + '">'; }).join('') + '</datalist></label>' +
      '<label class="field"><span>ชื่อใบงาน</span><input class="input" id="fTitle" value="' + esc(a.title) + '"></label>' +
      '<label class="field"><span>ชื่อไฟล์ HTML <small class="muted">(เว้นว่าง = คะแนนนอกระบบ เช่น สอบ)</small></span><input class="input" id="fFile" value="' + esc(a.file) + '" placeholder="ws03-solar-system.html"></label>' +
      '<label class="field" style="grid-column:1/-1"><span>วิดีโออธิบายใบงาน <small class="muted">(ไม่ใส่ก็ได้ · ลิงก์ YouTube บรรทัดละคลิป · บรรทัดเวลาใต้ลิงก์ = จุดอธิบาย)</small></span>' +
        '<textarea class="input" id="fVideos" rows="4" placeholder="https://youtu.be/xxxxxxxxxxx | อธิบายภาพรวม&#10;0:00 ภาพรวมใบงาน&#10;2:30 ข้อ 1–3 วาดวงรี&#10;https://youtu.be/yyyyyyyyyyy | ข้อ 4–5" style="font-family:var(--font-mono,monospace);font-size:.88rem">' + esc(a.videos || '') + '</textarea>' +
        '<div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><button type="button" class="btn btn-sm" id="fVidCheck">' + icon('check') + ' ตรวจลิงก์ + เติมชื่อคลิป</button><span class="small muted" id="fVidNote"></span></div>' +
        '<div id="fVidList" class="vid-check"></div></label>' +
      '<label class="field"><span>คะแนนเต็ม' + (a.keyTotal ? ' <small class="muted">(เฉลยคิดเต็ม ' + a.keyTotal + ' · ตั้งต่างได้ ระบบแปลงให้)</small>' : '') + '</span><input class="input" type="number" min="0" step="any" id="fFull" value="' + esc(a.full) + '"></label>' +
      '<label class="field switch"><input type="checkbox" id="fReq"' + (a.required ? ' checked' : '') + '><span style="margin:0">บังคับส่ง (ค้าง = ติด ร)</span></label>' +
      '<label class="field switch"><input type="checkbox" id="fComplete"' + (a.complete ? ' checked' : '') + '><span style="margin:0">ให้คะแนนเต็มเมื่อส่ง (ไม่คิดถูก-ผิด)</span></label></div>' +
      '<p class="small muted" style="margin-top:-4px">ติ๊ก "ให้คะแนนเต็มเมื่อส่ง" = ใครส่งได้คะแนนเต็มทันที รวมคนที่ส่งไปแล้ว · ครูยังดูคำตอบถูก-ผิดได้ในแท็บตรวจงาน และแก้คะแนนรายคนได้ · เหมาะกับแบบทดสอบก่อนเรียน</p>' +
      '<h3 style="margin-top:18px">กำหนดส่งแยกห้อง</h3><p class="small muted">ช่อง "ค่าเริ่มต้น" ใช้กับทุกห้องที่ไม่ได้กำหนดแยก · เว้นว่างทั้งหมด = ทุกห้อง ไม่มีกำหนดส่ง · ถ้ากรอกเฉพาะบางห้องโดยไม่กรอกค่าเริ่มต้น = มอบหมายเฉพาะห้องนั้น</p>' +
      '<div class="form-grid">' + dueRow('default', 'ค่าเริ่มต้น (ทุกห้อง)') + rooms.map(function (r) { return dueRow(r, r); }).join('') + '</div>' +
      '<div class="row" style="margin-top:16px"><button class="btn btn-ghost" id="fCancel">ยกเลิก</button>' +
      (isNew ? '' : '<button class="btn btn-danger btn-sm" id="fDelete">' + icon('x') + ' ลบใบงาน</button>') + '<span class="spacer"></span><button class="btn btn-primary" id="fSave">' + icon('save') + ' บันทึก</button></div></div>';
    void mode;
    $('#asgForm').scrollIntoView({ behavior: 'smooth' });
    $('#fCancel').onclick = function () { $('#asgForm').innerHTML = ''; };
    $('#fSave').onclick = async function () {
      var d = {};
      $$('[data-due]').forEach(function (inp) { if (inp.value) d[inp.dataset.due] = inp.value.replace('T', ' '); });
      var payload = { id: $('#fId').value.trim(), term: $('#fTerm').value, cat: $('#fCat').value, lesson: $('#fLesson').value.trim(), title: $('#fTitle').value.trim(), file: $('#fFile').value.trim(),
        full: +$('#fFull').value, required: $('#fReq').checked, complete: $('#fComplete').checked, videos: $('#fVideos').value.trim(), due: d };
      if (!payload.id || !payload.title) return UI.toast('กรอกรหัสและชื่อรายการให้ครบ', 'err');
      if (!payload.file && !await UI.confirm('ไม่มีไฟล์ใบงาน', 'บันทึกเป็น<b>คะแนนนอกระบบ</b> (เช่น สอบกลางภาค) — นักเรียนเห็นเฉพาะในหน้าผลการเรียน ครูใส่คะแนนด้วยปุ่มนำเข้าคะแนน หรือกรอกรายคนในแท็บตรวจงาน', 'บันทึก')) return;
      busy(this, true, 'กำลังบันทึก...');
      try { await API.call('saveAssignment', payload); UI.toast('บันทึกใบงานแล้ว', 'ok'); switchTab('assign'); }
      catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
    };
    $('#fVidCheck').onclick = async function () {
      var lines = $('#fVideos').value.split(/\r?\n/);
      var clips = UI.parseVideos(lines.join('\n'));
      if (!clips.length) { $('#fVidNote').textContent = 'ยังไม่มีลิงก์ YouTube'; $('#fVidList').innerHTML = ''; return; }
      busy(this, true, 'กำลังตรวจ...');
      var out = [], bad = 0;
      for (var i = 0; i < lines.length; i++) {
        var u = lines[i].match(/https?:\/\/\S+/);
        if (!u) continue;
        var info = await API.call('ytInfo', { url: u[0] }).catch(function () { return { ok: false, reason: 'offline' }; });
        var hasTitle = lines[i].replace(u[0], '').replace(/^[\s|:\-–]+/, '').trim();
        if (info.ok && !hasTitle && info.title) lines[i] = u[0] + ' | ' + info.title;
        if (!info.ok && info.reason !== 'offline') bad++;
        out.push('<div class="' + (info.ok ? 'ok' : info.reason === 'offline' ? '' : 'bad') + '">' + (info.ok ? '✓ ' : info.reason === 'offline' ? '• ' : '✗ ') +
          esc(info.ok ? info.title : u[0]) + (info.ok ? '' : ' — ' + esc(info.message || (info.reason === 'notyoutube' ? 'ไม่ใช่ลิงก์ YouTube (ใช้ได้ถ้าเป็นลิงก์ฝังอื่น)' : 'ตรวจไม่ได้'))) + '</div>');
      }
      $('#fVideos').value = lines.join('\n');
      clips = UI.parseVideos($('#fVideos').value);
      $('#fVidList').innerHTML = out.join('') + '<div class="small muted" style="margin-top:4px">' + clips.map(function (c) {
        return '▶ ' + esc(c.title) + (c.marks.length ? ' (' + c.marks.map(function (m) { return UI.fmtSec(m.t) + ' ' + esc(m.label); }).join(', ') + ')' : '');
      }).join('<br>') + '</div>';
      $('#fVidNote').textContent = bad ? 'มี ' + bad + ' ลิงก์ที่นักเรียนดูไม่ได้ — แก้ใน YouTube Studio' : 'พบ ' + clips.length + ' คลิป';
      busy(this, false);
    };
    if ($('#fDelete')) $('#fDelete').onclick = async function () {
      if (!await UI.confirm('ลบใบงาน ' + esc(a.id + ' ' + a.title) + '?',
        'ใบงานจะหายจากหน้านักเรียนและไม่นับคะแนนทันที<br>งานที่นักเรียนส่งแล้วยังเก็บไว้ในแท็บ 5_Submissions — ถ้าเพิ่มใบงานรหัสเดิมกลับมา คะแนนจะกลับมาด้วย', 'ลบใบงาน', 'btn-danger')) return;
      busy(this, true, 'กำลังลบ...');
      try {
        var r = await API.call('deleteAssignment', { id: a.id });
        UI.toast('ลบใบงาน ' + a.id + ' แล้ว' + (r.submissionsKept ? ' (เก็บงานที่ส่งแล้ว ' + r.submissionsKept + ' รายการไว้ในชีต)' : ''), 'ok');
        switchTab('assign');
      } catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
    };
  }

  /* ============================ ตรวจงาน ============================ */

  async function tabGrade(pane) {
    await loadInit();
    var G = S.grade;
    var tl = termAsgs();
    if (!tl.some(function (a) { return a.id === G.asg; })) G.asg = '';
    G.asg = G.asg || (tl.filter(function (a) { return a.manual; })[0] || tl[0] || {}).id || '';
    if (G.room === null) G.room = S.room;
    pane.innerHTML = '<div class="card"><div class="form-grid"><label class="field"><span>ใบงาน</span><select class="input" id="gAsg">' +
      tl.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === G.asg ? ' selected' : '') + '>' + esc(a.id + ' · ' + a.title) + (a.manual ? ' (มีอัตนัย)' : '') + '</option>'; }).join('') +
      '</select></label><label class="field"><span>ห้อง</span>' + roomSelect('gRoom', G.room, true) + '</label>' +
      '<label class="field switch"><input type="checkbox" id="gOnly" checked><span style="margin:0">แสดงเฉพาะที่ส่งแล้ว / มีฉบับร่าง</span></label></div>' +
      '<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn btn-sm" id="gImportBtn">' + icon('download') + ' นำเข้าคะแนนเดิม</button></div></div>' +
      '<div id="impCard"></div>' +
      '<div class="grade-layout" style="margin-top:16px"><div class="card" id="gList"></div><div class="card" id="gDetail"><div class="empty">' + icon('edit') + '<p>เลือกนักเรียนเพื่อตรวจ</p></div></div></div>';
    $('#gAsg').onchange = function () { G.asg = this.value; G.idx = -1; load(); };
    $('#gRoom').onchange = function () { G.room = this.value; S.room = this.value; G.idx = -1; load(); };
    $('#gOnly').onchange = drawList;
    $('#gImportBtn').onclick = function () {
      if ($('#impCard').innerHTML) { $('#impCard').innerHTML = ''; return; }
      if (!G.asg) return UI.toast('ยังไม่มีใบงานในรายวิชานี้', 'err');
      importPanel(G.asg, load);
    };
    async function load() {
      $('#gList').innerHTML = UI.loadingHTML('กำลังโหลดงานที่ส่ง...');
      if (!G.asg) { if ($('#gList')) $('#gList').innerHTML = '<p class="muted">ยังไม่มีใบงานในรายวิชานี้</p>'; return; }
      try {
        G.data = await API.call('submissions', { assignmentId: G.asg, room: G.room });
        // คะแนนนอกระบบ (สอบ): แสดงทุกคนเพื่อกรอกคะแนนเรียงคน
        if (G.data.assignment.offline && $('#gOnly')) $('#gOnly').checked = false;
        if ($('#gList')) drawList();
      }
      catch (e) { $('#gList').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
    }
    load();
  }

  /* ---------- นำเข้าคะแนนเดิม (คัดลอกจากชีตเก่า → วาง → ตรวจ → ยืนยัน) ---------- */
  function importPanel(asgId, reload) {
    var a = S.init.assignments.filter(function (x) { return x.id === asgId; })[0] || { id: asgId, title: asgId, full: '' };
    var box = $('#impCard');
    box.innerHTML = '<div class="card" style="margin-top:16px;border-color:rgba(251,191,36,.45)">' +
      '<div class="card-title">' + icon('download') + '<h3>นำเข้าคะแนนเดิม · ' + esc(a.id + ' ' + a.title) + ' (เต็ม ' + esc(a.full) + ')</h3></div>' +
      '<ol class="small muted" style="margin:0 0 10px 18px;line-height:1.8">' +
        '<li>เปิดชีตเก่า ลากคลุมตั้งแต่คอลัมน์ <b>เลขประจำตัว</b> ไปจนถึงคอลัมน์ <b>คะแนน</b> (มีชื่อ/เลขที่ติดมาด้วยได้ · คะแนนต้องเป็นคอลัมน์ขวาสุด) แล้วกด Ctrl+C</li>' +
        '<li>คลิกในกล่องด้านล่าง แล้วกด Ctrl+V · วางทีละห้องหรือทุกห้องพร้อมกันก็ได้</li>' +
        '<li>กด "ตรวจสอบ" ดูตัวอย่างก่อน แล้วจึงกด "ยืนยันนำเข้า"</li></ol>' +
      '<textarea class="input" id="impText" rows="8" placeholder="10001&#9;นายพินิจ ...&#9;8&#10;10002&#9;นางสาว ...&#9;9.5" style="font-family:var(--font-mono,monospace);font-size:.9rem"></textarea>' +
      '<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:10px"><label class="row small">คะแนนเต็มในชีตเก่า <input class="input" type="number" min="0" step="any" id="impSrc" value="' + esc(a.keyTotal && !a.complete ? a.keyTotal : a.full) + '" style="width:90px;min-height:36px"></label>' +
        '<span class="small muted" id="impSrcNote"></span></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:14px;margin-top:10px"><span class="small muted">ถ้านักเรียนมีคะแนนใบงานนี้อยู่แล้ว:</span>' +
        '<label class="row small"><input type="radio" name="impMode" value="skip" checked> ข้าม (เก็บคะแนนเดิมในระบบ)</label>' +
        '<label class="row small"><input type="radio" name="impMode" value="overwrite"> เขียนทับด้วยคะแนนที่วาง</label>' +
        '<span class="spacer"></span><button class="btn btn-sm btn-ghost" id="impClose">ปิด</button><button class="btn btn-sm btn-primary" id="impCheck">' + icon('check') + ' ตรวจสอบ</button></div>' +
      '<div id="impPreview"></div></div>';
    $('#impText').focus();
    var srcNote = function () {
      var v = +$('#impSrc').value;
      $('#impSrcNote').innerHTML = v && v !== +a.full ? 'ระบบแปลงเป็นเต็ม ' + esc(a.full) + ' ให้ (เช่น ได้ ' + v + ' → ' + a.full + ' · ได้ ' + (v / 2) + ' → ' + (Math.round(a.full / 2 * 100) / 100) + ')' : 'เต็มเท่ากับในระบบ ไม่ต้องแปลง';
    };
    $('#impSrc').oninput = srcNote; srcNote();
    function srcFull() { return +$('#impSrc').value || a.full; }
    $('#impClose').onclick = function () { box.innerHTML = ''; };
    function lines() {
      return $('#impText').value.split(/\r?\n/).map(function (l) {
        return l.indexOf('\t') >= 0 ? l.split('\t') : l.split(/\s*,\s*|\s+/);
      }).filter(function (c) { return c.join('').trim(); });
    }
    function mode() { return $('input[name=impMode]:checked').value; }
    function tbl(list, withOld) {
      if (!list.length) return '';
      return '<div class="tbl-wrap" style="max-height:260px;overflow:auto"><table class="tbl"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>เลขประจำตัว</th><th>ชื่อ</th>' + (withOld ? '<th class="num">เดิม</th>' : '') + '<th class="num">คะแนน</th></tr></thead><tbody>' +
        list.map(function (x) {
          return '<tr><td>' + esc(x.room) + '</td><td>' + esc(x.no) + '</td><td>' + esc(x.id) + '</td><td>' + esc(x.name) + '</td>' +
            (withOld ? '<td class="num muted">' + esc(x.old) + '</td>' : '') + '<td class="num"><b style="color:var(--gold)">' + esc(x.score) + '</b>' +
            (x.raw !== undefined && +x.raw !== +x.score ? ' <small class="muted">(จาก ' + esc(x.raw) + ')</small>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    function warn(title, items) {
      return items.length ? '<div class="alert warn" style="margin-top:10px">' + icon('alert') + '<div><b>' + title + ' (' + items.length + ')</b><br><span class="small">' + items.map(esc).join(' · ') + '</span></div></div>' : '';
    }
    function show(r) {
      var n = r.add.length + r.update.length;
      var sum = '<div class="row" style="flex-wrap:wrap;gap:8px;margin:14px 0 6px">' +
        '<span class="chip done">เพิ่มใหม่ ' + r.add.length + ' คน</span>' +
        (r.update.length ? '<span class="chip review">เขียนทับ ' + r.update.length + ' คน</span>' : '') +
        (r.keep.length ? '<span class="chip todo">มีคะแนนอยู่แล้ว (ข้าม) ' + r.keep.length + ' คน</span>' : '') +
        (r.ignored ? '<span class="small muted">ข้ามบรรทัดหัวตาราง/ว่าง ' + r.ignored + ' บรรทัด</span>' : '') + '</div>';
      var warns = warn('ไม่พบเลขประจำตัวในรายชื่อนักเรียน', r.unknown) +
        warn('คะแนนไม่ถูกต้อง (ไม่นำเข้า)', r.invalid.map(function (x) { return x.id + ' ' + x.name + ' = ' + x.raw + ' (' + x.reason + ')'; })) +
        warn('ไม่มีคะแนน เช่น ช่องว่าง/ขาดส่ง (ไม่นำเข้า)', r.noScore.map(function (x) { return x.id + ' ' + x.name; })) +
        warn('เลขประจำตัวซ้ำ (ใช้คะแนนบรรทัดล่างสุด)', r.dup);
      if (r.done) {
        $('#impPreview').innerHTML = '<div class="alert ok" style="margin-top:14px">' + icon('check') + '<div>นำเข้าแล้ว: เพิ่มใหม่ ' + r.add.length + ' คน' + (r.update.length ? ' · เขียนทับ ' + r.update.length + ' คน' : '') + ' · คะแนนขึ้นในผลการเรียนของนักเรียนทันที</div></div>' + warns;
        $('#impText').value = '';
        return;
      }
      $('#impPreview').innerHTML = sum + warns +
        (r.add.length ? '<h4 style="margin:14px 0 6px">จะเพิ่มใหม่</h4>' + tbl(r.add) : '') +
        (r.update.length ? '<h4 style="margin:14px 0 6px">จะเขียนทับ</h4>' + tbl(r.update, true) : '') +
        (r.keep.length ? '<details style="margin-top:10px"><summary class="small muted">มีคะแนนอยู่แล้ว ไม่แตะ (' + r.keep.length + ')</summary>' + tbl(r.keep, true) + '</details>' : '') +
        '<div class="row" style="justify-content:flex-end;margin-top:14px">' + (n ?
          '<button class="btn btn-gold" id="impGo">' + icon('save') + ' ยืนยันนำเข้า ' + n + ' คน</button>' :
          '<span class="muted small">ไม่มีคะแนนที่จะนำเข้า</span>') + '</div>';
      if (n) $('#impGo').onclick = async function () {
        busy(this, true, 'กำลังนำเข้า...');
        try {
          var done = await API.call('importScores', { assignmentId: asgId, lines: lines(), mode: mode(), srcFull: srcFull() });
          UI.toast('นำเข้าคะแนนแล้ว ' + (done.add.length + done.update.length) + ' คน', 'ok');
          show(done);
          if (reload) reload();
        } catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
      };
    }
    $('#impCheck').onclick = async function () {
      var ls = lines();
      if (!ls.length) return UI.toast('วางข้อมูลคะแนนก่อน', 'err');
      busy(this, true, 'กำลังตรวจ...');
      try { show(await API.call('importScores', { assignmentId: asgId, lines: ls, mode: mode(), srcFull: srcFull(), dryRun: true })); }
      catch (e) { UI.toast(e.message, 'err'); }
      busy(this, false);
    };
  }

  function gradeRows() {
    var G = S.grade, only = $('#gOnly') && $('#gOnly').checked;
    return G.data.list.filter(function (s) { return !only || s.submitted || s.draft; });
  }

  function drawList() {
    var G = S.grade, rows = gradeRows(), d = G.data;
    var sent = d.list.filter(function (s) { return s.submitted; });
    var pend = d.assignment.complete ? [] : sent.filter(function (s) { return s.teacher === null; });
    var drafts = d.list.filter(function (s) { return s.draft; });
    $('#gList').innerHTML = '<div class="row-between" style="margin-bottom:10px"><b>' + esc(d.assignment.title) + '</b><span class="small muted">' + (d.assignment.offline ? 'มีคะแนนแล้ว ' + sent.length + '/' + d.list.length + ' · คลิกชื่อเพื่อกรอกคะแนน' :
        'ส่งแล้ว ' + sent.length + '/' + d.list.length + ' · รอตรวจ ' + pend.length + ' · มีร่างยังไม่ส่ง ' + drafts.length) + '</span></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + (G.room ? '' : '<th>ห้อง</th>') + '<th>เลขที่</th><th>ชื่อ</th><th>สถานะ</th><th class="num">อัตโนมัติ</th><th class="num">ครูให้</th></tr></thead><tbody>' +
      rows.map(function (s, i) {
        return '<tr class="clickable' + (i === G.idx ? ' sel' : '') + '" data-i="' + i + '">' + (G.room ? '' : '<td>' + esc(s.room) + '</td>') + '<td>' + esc(s.no) + '</td><td>' + esc(s.name) + '</td><td>' +
          (s.submitted ? '<span class="chip ' + (s.status === 'ส่งช้า' ? 'late' : 'done') + '">' + esc(s.status) + '</span>' + (s.note ? ' <span class="small muted" title="' + esc(s.note) + '">' + (/^นำเข้า/.test(s.note) ? 'นำเข้า' : /^ครูกรอก/.test(s.note) ? 'ครูกรอก' : 'ครูส่งแทน') + '</span>' : '') :
            s.draft ? '<span class="chip review">มีร่าง ' + s.draft.count + ' ข้อ</span>' : '<span class="chip todo">' + (d.assignment.offline ? 'ยังไม่มีคะแนน' : 'ยังไม่ส่ง') + '</span>') + '</td>' +
          '<td class="num">' + (s.submitted ? s.auto : '-') + '</td><td class="num">' + (s.teacher === null || s.teacher === undefined ? (s.submitted ? (d.assignment.complete ? '<b style="color:var(--gold)">' + s.final + '</b>' : '<span style="color:var(--review)">รอตรวจ</span>') : '-') : '<b style="color:var(--gold)">' + s.teacher + '</b>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (rows.length ? '' : '<p class="muted" style="text-align:center;padding:16px">ยังไม่มีนักเรียน' + (G.room ? 'ห้องนี้' : '') + 'ส่งใบงานนี้</p>');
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
    if (!s.submitted && !s.draft && d.assignment.offline) {
      // คะแนนนอกระบบ: กรอกคะแนนได้เลย แล้ว Enter ไปคนถัดไป
      box.innerHTML = '<p class="eyebrow">เลขที่ ' + esc(s.no) + ' · ' + esc(s.id) + '</p><h3 style="margin:0">' + esc(s.name) + '</h3>' +
        '<p class="small muted">' + esc(d.assignment.title) + ' · คะแนนนอกระบบ ยังไม่มีคะแนน</p>' +
        '<div class="ws-toolbar" style="margin-top:14px"><label class="row">คะแนน <input class="input" type="number" step="0.5" min="0" max="' + d.assignment.full + '" id="gScore" style="width:100px;min-height:40px"> / ' + d.assignment.full + '</label>' +
        '<span class="spacer"></span><button class="btn btn-gold" id="gSave">' + icon('check') + ' บันทึก & ถัดไป</button></div>';
      $('#gScore').focus();
      $('#gScore').onkeydown = function (e) { if (e.key === 'Enter') $('#gSave').click(); };
      $('#gSave').onclick = async function () {
        var val = $('#gScore').value;
        if (val === '') return UI.toast('กรอกคะแนนก่อน', 'err');
        busy(this, true, 'บันทึก...');
        try {
          await API.call('setScore', { assignmentId: d.assignment.id, studentId: s.id, score: val });
          s.submitted = true; s.teacher = +val; s.final = +val; s.auto = 0; s.status = 'ตรงเวลา'; s.note = 'ครูกรอกคะแนน'; s.answers = {}; s.detail = {};
          UI.toast('บันทึก ' + s.name + ' = ' + val, 'ok');
          var next = rows.findIndex(function (x, i) { return i > G.idx && !x.submitted; });
          if (next >= 0) G.idx = next;
          drawList(); drawDetail();
        } catch (e) { UI.toast(e.message, 'err'); busy(this, false); }
      };
      return;
    }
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
      (function () {
        var A = d.assignment, sc = A.complete ? 1 : (A.scale || 1), kt = A.keyTotal || A.full;
        var raw = sc !== 1;   // แปลงคะแนน: ครูกรอกตามเฉลย (เช่น /19) ระบบแปลงเป็นเต็มที่ตั้ง (เช่น /10)
        var cur = s.teacher !== null ? (raw ? Math.round(s.teacher / sc * 100) / 100 : s.teacher) : (raw ? s.auto : (s.final !== undefined ? s.final : s.auto));
        return '<div class="ws-toolbar" style="position:sticky;bottom:12px"><span>' + (A.complete ? 'คะแนนส่งงาน <b>' + A.full + '</b> <span class="small muted">(ถูก-ผิด ' + s.auto + ')</span>' :
            'อัตโนมัติ <b>' + s.auto + '</b>' + (raw ? '/' + kt : '')) + '</span>' +
          '<label class="row">' + (raw ? 'คะแนนตามเฉลย' : 'คะแนนรวมที่ให้') + ' <input class="input" type="number" step="0.5" min="0" max="' + (raw ? kt : A.full) + '" id="gScore" data-raw="' + (raw ? 1 : '') + '" data-sc="' + sc + '" style="width:100px;min-height:40px" value="' + cur + '"> / ' + (raw ? kt : A.full) +
          (raw ? ' <span class="small" id="gConv" style="color:var(--gold)"></span>' : '') + '</label>';
      })() +
      '<span class="spacer"></span><button class="btn btn-sm btn-danger" id="gReopen">ให้ส่งใหม่</button><button class="btn btn-gold" id="gSave">' + icon('check') + ' บันทึก & ถัดไป</button></div>';
    $('#gPrev').onclick = function () { if (G.idx > 0) { G.idx--; drawList(); drawDetail(); } };
    $('#gNext').onclick = function () { if (G.idx < rows.length - 1) { G.idx++; drawList(); drawDetail(); } };
    $('#gScore').focus(); $('#gScore').select();
    var conv = function () {
      var el = $('#gScore');
      if (!el.dataset.raw || !$('#gConv')) return;
      $('#gConv').textContent = el.value === '' ? '' : '→ ' + (Math.round(+el.value * +el.dataset.sc * 100) / 100) + ' / ' + d.assignment.full;
    };
    $('#gScore').oninput = conv; conv();
    $('#gScore').onkeydown = function (e) { if (e.key === 'Enter') $('#gSave').click(); };
    $('#gSave').onclick = async function () {
      var val = $('#gScore').value;
      busy(this, true, 'บันทึก...');
      try {
        var r = await API.call('setScore', $('#gScore').dataset.raw && val !== '' ?
          { assignmentId: d.assignment.id, studentId: s.id, raw: val } : { assignmentId: d.assignment.id, studentId: s.id, score: val });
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
