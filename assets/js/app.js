/**
 * app.js — Master Shell ของนักเรียน
 * หน้า: #/home  #/checkin  #/ws/<รหัสใบงาน>  #/tracker  #/grades
 * เปิดจาก Rich Menu ด้วย https://liff.line.me/<LIFF_ID>?page=checkin (หรือ worksheets / tracker / grades)
 */
(function () {
  'use strict';
  var CFG = window.LMS_CONFIG;
  var icon = UI.icon, esc = UI.esc;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var state = {
    student: null,
    report: null,      // รายงานของภาคเรียนที่เลือกอยู่
    terms: [],         // [{id, name, sub, lessons, open, report}]
    termId: '',
    trackerFilter: 'all',
    ws: null,          // ใบงานที่เปิดอยู่ { id, data, frameReady, locked, dirty, lastAnswers }
    syncTimer: null,   // ตัวจับเวลาบันทึกร่างออนไลน์
    pending: {},       // คำขอที่รอคำตอบจาก iframe
    openLessons: {}
  };

  var main = $('#main');

  /* ============================ เริ่มระบบ ============================ */

  async function boot() {
    if (CFG.MOCK) document.body.insertAdjacentHTML('beforeend', '<div class="mock-banner">โหมดทดลอง (ข้อมูลจำลอง)</div>');
    main.innerHTML = UI.loadingHTML('กำลังเชื่อมต่อสถานีอวกาศ...');
    try {
      await API.init();
      var me = await API.call('me');
      if (!me.bound) return renderBind();
      state.student = me.student;
      await refresh();
      startRouting();
    } catch (e) {
      renderFatal(e);
    }
  }

  function startRouting() {
    renderChrome();
    var page = new URLSearchParams(location.search).get('page');
    var map = { checkin: '#/checkin', worksheets: '#/ws', worksheet: '#/ws', tracker: '#/tracker', grades: '#/grades', home: '#/home' };
    var ws = new URLSearchParams(location.search).get('ws');
    if (ws) location.hash = '#/ws/' + ws;
    else if (page && map[page] && !location.hash) location.hash = map[page];
    window.addEventListener('hashchange', route);
    route();
  }

  async function refresh() {
    var d = await API.call('dashboard');
    state.student = d.student;
    state.terms = d.terms || [{ id: '', name: CFG.COURSE, sub: CFG.TERM, lessons: [], open: true, report: d.report }];
    var keep = state.termId || sessionStorage.getItem('astrolms-term');
    if (!openTerm(keep)) keep = d.termId || (state.terms.filter(function (t) { return t.open; })[0] || {}).id;
    setTerm(keep);
  }

  /* ============================ เอกสารประกอบการสอน ============================
   * PDF ดาวน์โหลด · สไลด์ (ใหญ่สุดเท่าที่จอแสดงได้ + เต็มจอ) · คลิป · ลิงก์
   */
  var docsCache = null;
  async function renderDocs(lessonPick) {
    main.innerHTML = '<div class="view view-wide stack">' + termBarHTML() + '<div class="card empty"><span class="spinner"></span><p>กำลังเปิดคลังเอกสาร...</p></div></div>';
    try { docsCache = await API.call('materials'); }
    catch (e) { main.innerHTML = '<div class="view"><div class="alert">' + icon('alert') + esc(e.message) + '</div></div>'; return; }
    var t = curTerm() || {};
    var list = docsCache.filter(function (m) { return !t.id || m.term === t.id; });
    // วิดีโออธิบายใบงานของรายวิชานี้ (มาจากช่อง "วิดีโออธิบายใบงาน" ในใบงาน)
    var wsVids = works().filter(function (i) { return UI.parseVideos(i.videos).length; });
    var hasLesson = function (l) { return list.some(function (m) { return m.lesson === l; }) || wsVids.some(function (i) { return i.lesson === l; }); };
    var plan = t.lessons || [], lessons = [];
    plan.forEach(function (l) { if (hasLesson(l)) lessons.push(l); });
    list.concat(wsVids).forEach(function (m) { if (lessons.indexOf(m.lesson) < 0) lessons.push(m.lesson); });
    var head = termBarHTML() + '<div><p class="eyebrow">Library · ' + termLabel() + '</p><h1>เอกสารประกอบการสอน</h1></div>';
    if (!list.length && !wsVids.length) {
      main.innerHTML = '<div class="view stack">' + head + '<div class="card empty">' + icon('telescope') + '<h2>ยังไม่มีเอกสาร</h2><p>ครูยังไม่ได้เพิ่มเอกสารในรายวิชานี้</p></div></div>';
      return;
    }
    var cur = lessons.indexOf(lessonPick) >= 0 ? lessonPick : (lessons.indexOf(state.docLesson) >= 0 ? state.docLesson : lessons[0]);
    state.docLesson = cur;
    var items = list.filter(function (m) { return m.lesson === cur; });
    var by = function (type) { return items.filter(function (m) { return m.type === type; }); };
    var pdfs = by('pdf'), slides = by('slides'), vids = by('video'), links = by('link');
    var chips = lessons.length > 1 ? '<div class="unit-bar">' + lessons.map(function (l) {
      return '<a class="unit-chip' + (l === cur ? ' active' : '') + '" href="#/docs/' + encodeURIComponent(l) + '">' + esc(l || 'อื่น ๆ') + '</a>';
    }).join('') + '</div>' : '';
    var sec = function (ic, title, tag, body) {
      return '<section><div class="sec-title">' + icon(ic) + '<h2>' + title + '</h2>' + (tag ? '<span class="tag">' + tag + '</span>' : '') + '</div>' + body + '</section>';
    };
    var html = '<div class="view view-wide stack">' + head + chips;
    if (slides.length) {
      html += sec('telescope', 'สไลด์ประกอบการสอน', 'เหมือนที่ครูเปิดในห้อง',
        (slides.length > 1 ? '<div class="unit-bar slide-pick">' + slides.map(function (m, i) {
          return '<button class="unit-chip' + (i ? '' : ' active') + '" data-slide="' + i + '">' + esc(m.title) + '</button>';
        }).join('') + '</div>' : '') +
        '<div class="slide-wrap"><div class="slide-stage" id="slideStage"></div></div>' +
        '<div class="slide-bar"><b id="slideTitle"></b><span class="spacer"></span>' +
          '<a class="btn btn-sm btn-ghost" id="slideOpen" target="_blank" rel="noopener">' + icon('send') + ' เปิดในแท็บใหม่</a>' +
          '<button class="btn btn-sm btn-primary" id="slideFull">⛶ เต็มจอ</button></div>' +
        '<p class="small muted" id="slideDesc"></p>');
    }
    if (pdfs.length) {
      html += sec('book', 'เอกสารดาวน์โหลด', 'PDF', '<div class="doc-grid">' + pdfs.map(function (m) {
        var md = UI.media(m.url);
        return '<div class="card doc-card"><div class="doc-thumb">' + (md.thumb ? '<img loading="lazy" src="' + esc(md.thumb) + '" alt="" onerror="this.remove()">' : '') +
          '<span class="pdf">PDF</span></div><div class="doc-meta"><h3>' + esc(m.title) + '</h3>' + (m.desc ? '<p>' + esc(m.desc) + '</p>' : '<p></p>') +
          '<div class="row"><button class="btn btn-sm btn-primary" data-view="' + esc(m.id) + '">อ่านออนไลน์</button>' +
          (md.download ? '<a class="btn btn-sm" href="' + esc(md.download) + '" target="_blank" rel="noopener" download>⬇ ดาวน์โหลด</a>' : '') + '</div></div></div>';
      }).join('') + '</div>');
    }
    if (vids.length) {
      html += sec('rocket', 'คลิปอนิเมชัน', 'ดูซ้ำได้', '<div class="vid-grid">' + vids.map(function (m) {
        var md = UI.media(m.url);
        return '<div class="vid">' + (md.video ? '<video src="' + esc(md.video) + '" controls playsinline preload="metadata"></video>' :
          '<div class="vid-frame"><iframe src="' + esc(md.embed) + '" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="' + esc(m.title) + '"></iframe></div>') +
          '<b>' + esc(m.title) + '</b>' + (m.desc ? '<small>' + esc(m.desc) + '</small>' : '') + '</div>';
      }).join('') + '</div>');
    }
    var wv = wsVids.filter(function (i) { return i.lesson === cur; });
    if (wv.length) {
      html += sec('book', 'วิดีโออธิบายใบงาน', 'สำหรับคนที่ไม่ได้มาเรียน', '<div class="vid-grid">' + wv.map(function (i) {
        return UI.parseVideos(i.videos).map(function (c) {
          return '<div class="vid"><div class="vid-frame"><iframe src="' + esc(c.media.embed) + '" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="' + esc(c.title) + '"></iframe></div>' +
            '<b>' + esc(i.title) + '</b><small>' + esc(c.title) + (c.marks.length ? ' · ' + c.marks.map(function (m) { return UI.fmtSec(m.t) + ' ' + esc(m.label); }).join(' · ') : '') +
            ' · <a href="#/ws/' + encodeURIComponent(i.id) + '">เปิดใบงาน →</a></small></div>';
        }).join('');
      }).join('') + '</div>');
    }
    if (links.length) {
      html += sec('constellation', 'ลิงก์เพิ่มเติม', '', '<div class="doc-grid">' + links.map(function (m) {
        return '<a class="card link-card" href="' + esc(UI.media(m.url).open) + '" target="_blank" rel="noopener"><b>' + esc(m.title) + '</b>' +
          (m.desc ? '<small class="muted">' + esc(m.desc) + '</small>' : '') + '</a>';
      }).join('') + '</div>');
    }
    main.innerHTML = html + '</div>';

    function showSlide(i) {
      var m = slides[i], md = UI.media(m.url);
      $('#slideStage').innerHTML = md.embeddable ?
        '<iframe src="' + esc(md.embed) + '" allow="autoplay; fullscreen" allowfullscreen title="' + esc(m.title) + '"></iframe>' :
        '<div class="empty"><p>ลิงก์นี้เปิดในหน้าเว็บไม่ได้ — กด "เปิดในแท็บใหม่"</p></div>';
      $('#slideTitle').textContent = m.title;
      $('#slideDesc').textContent = m.desc || 'แตะที่สไลด์หรือใช้ปุ่มลูกศรเพื่อเลื่อนสไลด์ · กด "เต็มจอ" เพื่อดูใหญ่สุด';
      $('#slideOpen').href = md.open;
      $$('.slide-pick [data-slide]').forEach(function (b) { b.classList.toggle('active', +b.dataset.slide === i); });
    }
    if (slides.length) {
      showSlide(0);
      main.querySelectorAll('[data-slide]').forEach(function (b) { b.onclick = function () { showSlide(+b.dataset.slide); }; });
      $('#slideFull').onclick = function () { mediaFull($('#slideStage iframe') && $('#slideStage iframe').src, $('#slideTitle').textContent, true); };
    }
    main.querySelectorAll('[data-view]').forEach(function (b) {
      b.onclick = function () {
        var m = pdfs.filter(function (x) { return x.id === b.dataset.view; })[0];
        var md = UI.media(m.url);
        mediaFull(md.embed, m.title, false, md.download);
      };
    });
  }

  /** เปิดเต็มจอ (สไลด์ 16:9 ขยายจนชนขอบจอ · PDF เต็มพื้นที่) — ใช้ Fullscreen API ถ้ามี ไม่มี (iPhone/LINE) ก็ขยายทับทั้งหน้า */
  function mediaFull(src, title, isSlide, download) {
    if (!src) return;
    var ov = document.createElement('div');
    ov.className = 'media-full' + (isSlide ? ' is-slide' : '');
    ov.innerHTML = '<div class="mf-bar"><b>' + esc(title) + '</b><span class="spacer"></span>' +
      (download ? '<a class="btn btn-sm" href="' + esc(download) + '" target="_blank" rel="noopener" download>⬇ ดาวน์โหลด</a>' : '') +
      '<button class="btn btn-sm btn-ghost" data-close aria-label="ปิด">' + icon('x') + ' ปิด</button></div>' +
      '<div class="mf-body"><div class="mf-frame"><iframe src="' + esc(src) + '" allow="autoplay; fullscreen" allowfullscreen title="' + esc(title) + '"></iframe></div></div>';
    document.body.appendChild(ov);
    document.body.classList.add('no-scroll');
    var close = function () {
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      ov.remove(); document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', onKey);
    };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.querySelector('[data-close]').onclick = close;
    ov.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && ov.isConnected && ov.dataset.fs) close(); });
    if (ov.requestFullscreen) ov.requestFullscreen().then(function () { ov.dataset.fs = 1; }).catch(function () {});
  }

  /* ============================ ภาคเรียน ============================ */

  function openTerm(id) {
    return state.terms.filter(function (t) { return t.open && t.id === id && t.report; })[0] || null;
  }
  function curTerm() { return openTerm(state.termId); }
  function setTerm(id) {
    var t = openTerm(id);
    state.termId = t ? t.id : '';
    state.report = t ? t.report : null;
    try { sessionStorage.setItem('astrolms-term', state.termId); } catch (x) { /* ignore */ }
  }
  /** แถบเลือกภาคเรียน (แสดงเมื่อมีมากกว่า 1 เทอม · เทอมที่ปิดเป็นรูปกุญแจ) */
  function termBarHTML() {
    if (state.terms.length < 2) return '';
    return '<div class="term-bar" role="tablist" aria-label="เลือกรายวิชา/ภาคเรียน">' + state.terms.map(function (t) {
      var on = t.id === state.termId;
      return t.open ?
        '<button type="button" role="tab" class="term-pill' + (on ? ' active' : '') + '" aria-selected="' + on + '" data-term="' + esc(t.id) + '">' +
          '<b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></button>' :
        '<span class="term-pill locked" title="ครูยังไม่เปิดภาคเรียนนี้">' + icon('lock') + '<b>' + esc(t.name) + '</b><small>ยังไม่เปิด</small></span>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-term]');
    if (!b || b.dataset.term === state.termId) return;
    setTerm(b.dataset.term);
    if (/^#\/ws\/./.test(location.hash)) location.hash = '#/ws'; else route();
  });
  function noTermHTML() {
    return '<div class="view stack">' + termBarHTML() + '<div class="card empty">' + icon('lock') +
      '<h2>ยังไม่เปิดภาคเรียน</h2><p>ครูยังไม่เปิดรายวิชาให้เข้าเรียน รอประกาศจากครูได้เลย</p></div></div>';
  }

  function route() {
    var parts = (location.hash || '#/home').replace(/^#\/?/, '').split('/');
    var page = parts[0] || 'home';
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === page); });
    window.scrollTo(0, 0);
    if (state.ws && state.ws.dirty) syncDraft(state.ws, false); // ออกจากหน้าใบงาน → เก็บร่างขึ้นออนไลน์ก่อน
    clearInterval(state.syncTimer);
    if (page !== 'ws') { state.ws = null; closeDock(); }
    if (!state.report) return noTermHTMLRender();
    // ลิงก์ตรงไปใบงานของอีกเทอม → สลับเทอมให้อัตโนมัติ
    if (page === 'ws' && parts[1]) {
      var wid = decodeURIComponent(parts[1]);
      if (!state.report.items.some(function (i) { return i.id === wid; })) {
        var other = state.terms.filter(function (t) { return t.open && t.report && t.report.items.some(function (i) { return i.id === wid; }); })[0];
        if (other) setTerm(other.id);
      }
    }
    switch (page) {
      case 'checkin': return renderCheckin();
      case 'ws': return renderWorksheets(decodeURIComponent(parts[1] || ''));
      case 'docs': return renderDocs(decodeURIComponent(parts[1] || ''));
      case 'tracker': return renderTracker();
      case 'grades': return renderGrades();
      default: return renderHome();
    }
  }

  function noTermHTMLRender() { main.innerHTML = noTermHTML(); }

  function renderChrome() {
    var s = state.student;
    $('#userChip').innerHTML = '<span class="avatar">' + esc((s.name.replace(/^(ด\.ช\.|ด\.ญ\.|นาย|นางสาว|นาง)/, '') || '?').charAt(0)) + '</span>' +
      '<span class="name">' + esc(s.name) + '</span><span class="muted">' + esc(s.room) + '</span>';
    $('#userChip').hidden = false;
    var items = [
      ['home', 'home', 'หน้าหลัก'], ['checkin', 'checkin', 'เช็คอิน'], ['ws', 'book', 'ใบงาน'], ['docs', 'telescope', 'เอกสาร'],
      ['tracker', 'list', 'ติดตามงาน'], ['grades', 'trophy', 'ผลการเรียน']
    ];
    var html = items.map(function (i) {
      return '<a href="#/' + i[0] + '" data-nav="' + i[0] + '">' + icon(i[1]) + '<span>' + i[2] + '</span></a>';
    }).join('');
    $('#navDesktop').innerHTML = html;
    $('#tabbar').innerHTML = html;
  }

  function renderFatal(e) {
    main.innerHTML = '<div class="view"><div class="card" style="max-width:520px;margin:40px auto;text-align:center">' +
      '<div class="empty">' + icon('comet') + '<h2>สัญญาณขาดหาย</h2><p>' + esc(e.message || e) + '</p>' +
      '<button class="btn btn-primary" onclick="location.reload()">' + icon('refresh') + ' ลองใหม่</button></div></div></div>';
  }

  /* ============================ ผูกบัญชี LINE ============================ */

  function renderBind() {
    main.innerHTML =
      '<div class="view"><div class="card card-glow" style="max-width:480px;margin:24px auto">' +
      '<div style="text-align:center"><div class="bind-orb">' + UI.armillary() + '</div>' +
      '<p class="eyebrow">ลงทะเบียนนักบินอวกาศ</p><h1>ยืนยันตัวตนนักเรียน</h1>' +
      '<p class="muted">กรอกเลขประจำตัวนักเรียนเพียงครั้งเดียว ระบบจะจดจำบัญชี LINE ของคุณ</p></div>' +
      '<form id="bindForm"><label class="field"><span>เลขประจำตัวนักเรียน</span>' +
      '<input class="input input-xl" id="sid" inputmode="numeric" autocomplete="off" maxlength="15" required placeholder="เช่น 12345"></label>' +
      '<button class="btn btn-primary btn-block" type="submit">' + icon('sparkle') + ' ค้นหาข้อมูล</button></form>' +
      '<div id="bindResult"></div>' +
      (CFG.MOCK ? '<p class="small muted" style="margin-top:14px">โหมดทดลอง: ลองกรอก <b>10001</b> หรือ 10002–10008 (ม.6/1), 10041 (ม.6/2)</p>' : '') +
      '</div></div>';
    $('#sid').focus();
    $('#bindForm').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var id = $('#sid').value.trim();
      var btn = ev.submitter || $('#bindForm button');
      btn.disabled = true;
      try {
        var s = await API.call('lookupStudent', { studentId: id });
        $('#bindResult').innerHTML =
          '<div class="card" style="margin-top:16px;background:rgba(56,189,248,.06)">' +
          '<p class="eyebrow">ใช่คุณหรือไม่?</p><h2>' + esc(s.name) + '</h2>' +
          '<p class="muted">ชั้น ' + esc(s.room) + ' · เลขที่ ' + esc(s.no) + ' · เลขประจำตัว ' + esc(s.id) + '</p>' +
          '<div class="row"><button class="btn btn-ghost" id="bindNo">ไม่ใช่</button><span class="spacer"></span>' +
          '<button class="btn btn-gold" id="bindYes">' + icon('rocket') + ' ใช่ ยืนยันผูกบัญชี</button></div></div>';
        $('#bindNo').onclick = function () { $('#bindResult').innerHTML = ''; $('#sid').select(); };
        $('#bindYes').onclick = async function () {
          this.disabled = true;
          try {
            var r = await API.call('bind', { studentId: id });
            state.student = r.student;
            UI.toast('ผูกบัญชีสำเร็จ ยินดีต้อนรับสู่ภารกิจ!', 'ok');
            await refresh();
            startRouting();
          } catch (e) { UI.toast(e.message, 'err'); this.disabled = false; }
        };
      } catch (e) {
        $('#bindResult').innerHTML = '<div class="alert" style="margin-top:14px">' + icon('alert') + '<div>' + esc(e.message) + '</div></div>';
      } finally { btn.disabled = false; }
    });
  }

  /* ============================ หน้าหลัก ============================ */

  function missionHTML(rep) {
    var c = rep.counts, sent = c.done + c.late, pct = c.all ? Math.round(sent / c.all * 100) : 0;
    return '<div class="mission">' +
      '<div class="row-between"><div><p class="eyebrow">Mission Progress</p><h3 style="margin:0">ภารกิจสำรวจ: ส่งแล้ว ' + sent + '/' + c.all + ' ใบงาน</h3></div>' +
      '<span class="mono" style="font-size:1.5rem;color:var(--nebula)">' + pct + '%</span></div>' +
      '<div class="mission-track"><div class="mission-fill" style="width:' + pct + '%"></div>' +
      '<span class="mission-rocket" style="left:' + Math.max(2, pct) + '%">' + icon('rocket', 'icon-lg') + '</span>' +
      '<span class="mission-goal">' + icon('planet', 'icon-lg') + '</span></div>' +
      '<div class="mission-legend"><span><b style="color:var(--ok)">' + c.done + '</b> ตรงเวลา</span><span><b style="color:var(--late)">' + c.late + '</b> ส่งช้า</span>' +
      '<span><b>' + c.todo + '</b> ยังไม่ส่ง</span><span><b style="color:var(--over)">' + c.overdue + '</b> เลยกำหนด</span></div></div>';
  }

  function renderHome() {
    var s = state.student, rep = state.report;
    var upcoming = works(rep).filter(function (i) { return i.state === 'todo' || i.state === 'overdue'; })
      .sort(function (a, b) { return (a.due ? new Date(a.due) : 9e15) - (b.due ? new Date(b.due) : 9e15); }).slice(0, 4);
    var hour = +new Date().toLocaleString('en-US', { timeZone: 'Asia/Bangkok', hour: 'numeric', hour12: false });
    var greet = hour < 12 ? 'อรุณสวัสดิ์' : hour < 17 ? 'สวัสดีตอนบ่าย' : 'ราตรีสวัสดิ์ใต้แสงดาว';
    main.innerHTML = '<div class="view stack">' +
      termBarHTML() +
      '<div class="card card-glow hero-card"><div class="hero-text"><p class="eyebrow">' + termLabel() + '</p>' +
      '<h1>' + greet + ', ' + esc(s.name) + '</h1>' +
      '<p class="muted" style="margin:0">ชั้น ' + esc(s.room) + ' · เลขที่ ' + esc(s.no) + ' · เลขประจำตัว ' + esc(s.id) + '</p>' +
      (upcoming[0] ? '<a class="btn btn-primary" style="margin-top:16px" href="#/ws/' + encodeURIComponent(upcoming[0].id) + '">' + icon('rocket') + ' ภารกิจถัดไป: ' + esc(upcoming[0].title) + '</a>' : '') +
      '</div>' + UI.armillary() + '</div>' +
      '<div class="card">' + missionHTML(rep) + '</div>' +
      '<div class="grid grid-4">' +
      tile('#/checkin', 'checkin', 'ti-blue', 'เช็คอินเข้าเรียน', 'มาแล้ว ' + rep.attendance.attended + '/' + rep.attendance.issued + ' คาบ') +
      tile('#/ws', 'book', 'ti-purple', 'ทำใบงาน', rep.counts.todo + rep.counts.overdue + ' ใบงานรอคุณอยู่') +
      tile('#/tracker', 'constellation', 'ti-green', 'ติดตามงาน', 'ดูสถานะทุกภารกิจ') +
      tile('#/grades', 'trophy', 'ti-gold', 'ผลการเรียน', 'เกรดปัจจุบัน ' + rep.grade) + '</div>' +
      '<div class="card"><div class="card-title">' + icon('comet') + '<h3>ภารกิจที่ใกล้ถึงกำหนด</h3></div>' +
      (upcoming.length ? '<div class="task-list">' + upcoming.map(taskHTML).join('') + '</div>' :
        '<div class="empty" style="padding:20px">' + icon('star') + '<p>เยี่ยมมาก! ส่งครบทุกภารกิจแล้ว</p></div>') + '</div>' +
      '</div>';
  }

  /** เฉพาะใบงานที่ทำในระบบ (คะแนนสอบ/คะแนนนอกระบบแสดงเฉพาะหน้าผลการเรียน) */
  function works(rep) { return (rep || state.report).items.filter(function (i) { return !i.offline; }); }

  function termLabel() {
    var t = curTerm();
    return t && t.id ? esc(t.name) + (t.sub ? ' · ' + esc(t.sub) : '') : esc(CFG.COURSE) + ' · ' + esc(CFG.TERM);
  }

  function tile(href, ic, cls, title, sub) {
    return '<a class="tile" href="' + href + '"><span class="tile-icon ' + cls + '">' + icon(ic) + '</span><b>' + title + '</b><small>' + esc(sub) + '</small></a>';
  }

  function taskHTML(it) {
    var ic = { done: 'check', late: 'clock', todo: 'planet', overdue: 'alert' }[it.state];
    var score = it.score !== null ? '<span>คะแนน <b style="color:var(--gold)">' + it.score + '</b>/' + it.full + '</span>' : '<span>เต็ม ' + it.full + ' คะแนน</span>';
    var dueTxt = it.submittedAt ? 'ส่งเมื่อ ' + UI.fmtDate(it.submittedAt) : (it.due ? 'กำหนดส่ง ' + UI.fmtDate(it.due) + ' · ' + UI.relDue(it.due) : 'ไม่มีกำหนดส่ง');
    return '<div class="task ' + it.state + '"><span class="task-icon">' + icon(ic, 'icon-lg') + '</span>' +
      '<div><div class="task-title">' + esc(it.title) + ' ' + (it.required ? '<span class="badge-req">บังคับส่ง</span>' : '') + '</div>' +
      '<div class="task-meta">' + UI.stateChip(it.state) + (it.pendingReview ? '<span class="chip review">รอครูตรวจ</span>' : '') +
      '<span>' + esc(dueTxt) + '</span>' + score + '</div></div>' +
      '<div class="task-action"><a class="btn btn-sm ' + (it.state === 'done' || it.state === 'late' ? '' : 'btn-primary') + '" href="#/ws/' + encodeURIComponent(it.id) + '">' +
      (it.state === 'done' || it.state === 'late' ? 'ดูงานที่ส่ง' : 'ทำใบงาน') + '</a></div></div>';
  }

  /* ============================ เช็คอิน ============================ */

  function renderCheckin() {
    main.innerHTML = '<div class="view"><div class="card card-glow" style="max-width:520px;margin:0 auto;text-align:center" id="ciCard">' +
      '<div class="tile-icon ti-blue" style="margin:0 auto 10px;width:60px;height:60px">' + icon('telescope', 'icon-lg') + '</div>' +
      '<p class="eyebrow">Check-in · ' + esc(state.student.room) + '</p><h1>เช็คอินเข้าห้องเรียน</h1>' +
      '<p class="muted">กรอกรหัส 5 หลักที่ครูแสดงบนจอ</p>' +
      '<form id="ciForm"><div class="code-boxes">' +
      [0, 1, 2, 3, 4].map(function (i) { return '<input maxlength="1" autocomplete="off" autocapitalize="characters" aria-label="ตัวที่ ' + (i + 1) + '" data-i="' + i + '">'; }).join('') +
      '</div><button class="btn btn-primary btn-block" type="submit">' + icon('rocket') + ' ส่งสัญญาณเช็คอิน</button></form>' +
      '<p class="small muted" style="margin-top:14px">มาเรียนแล้ว ' + state.report.attendance.attended + ' จาก ' + state.report.attendance.issued + ' คาบ</p></div></div>';
    var boxes = $$('.code-boxes input');
    boxes[0].focus();
    boxes.forEach(function (b, i) {
      b.addEventListener('input', function () {
        var v = b.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (v.length > 1) { fillFrom(i, v); return; }
        b.value = v;
        if (v && i < 4) boxes[i + 1].focus();
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !b.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ''; }
      });
      b.addEventListener('paste', function (e) {
        e.preventDefault();
        fillFrom(0, (e.clipboardData.getData('text') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
      });
    });
    function fillFrom(start, v) {
      for (var k = 0; k < v.length && start + k < 5; k++) boxes[start + k].value = v[k];
      boxes[Math.min(4, start + v.length)].focus();
    }
    $('#ciForm').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var code = boxes.map(function (b) { return b.value; }).join('');
      if (code.length !== 5) return UI.toast('กรอกรหัสให้ครบ 5 หลัก', 'err');
      var btn = $('#ciForm button');
      btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> กำลังส่งสัญญาณ...';
      try {
        var r = await API.call('checkIn', { code: code });
        $('#ciCard').innerHTML = '<div class="success-orb">' + icon('check') + '</div>' +
          '<p class="eyebrow">' + (r.already ? 'เช็คอินไว้แล้ว' : 'ลงจอดสำเร็จ') + '</p>' +
          '<h1>' + (r.already ? 'คุณเช็คอินคาบนี้ไปแล้ว' : 'เช็คอินเรียบร้อย!') + '</h1>' +
          '<p class="muted">' + esc(r.period || '') + (r.time ? ' · เวลา ' + UI.fmtTime(r.time) : '') + '</p>' +
          '<a class="btn btn-primary" href="#/ws">' + icon('book') + ' ไปทำใบงานต่อ</a>';
        refresh().catch(function () {});
      } catch (e) {
        UI.toast(e.message, 'err');
        btn.disabled = false; btn.innerHTML = icon('rocket') + ' ส่งสัญญาณเช็คอิน';
      }
    });
  }

  /* ============================ ใบงาน (Master Shell) ============================ */

  function lessonsOf(items) {
    var order = [], by = {};
    // เรียงบทตามลำดับในแท็บ 8_Terms ก่อน แล้วจึงบทอื่น ๆ ตามลำดับใบงาน
    var t = curTerm(), plan = (t && t.lessons) || [];
    var rank = function (l) { var i = plan.indexOf(l); return i < 0 ? plan.length : i; };
    items = items.slice().sort(function (a, b) { return rank(a.lesson) - rank(b.lesson); });
    items.forEach(function (it) {
      if (!by[it.lesson]) { by[it.lesson] = []; order.push(it.lesson); }
      by[it.lesson].push(it);
    });
    return order.map(function (l) { return { lesson: l, items: by[l] }; });
  }

  function sidebarHTML(currentId) {
    var groups = lessonsOf(works());
    return '<div class="ws-sidebar-head"><b class="row" style="font-family:var(--font-head)">' + icon('constellation') + ' แผนที่ภารกิจ</b>' +
      '<button class="btn btn-sm btn-ghost ws-toggle" data-close-sidebar aria-label="ปิด">' + icon('x') + '</button></div>' +
      (state.terms.length > 1 ? termBarHTML() : '') +
      groups.map(function (g) {
        var hasCurrent = g.items.some(function (i) { return i.id === currentId; });
        var open = state.openLessons[g.lesson] !== undefined ? state.openLessons[g.lesson] : (hasCurrent || groups.length <= 3);
        var sent = g.items.filter(function (i) { return i.state === 'done' || i.state === 'late'; }).length;
        return '<div class="acc' + (open ? ' open' : '') + '" data-lesson="' + esc(g.lesson) + '">' +
          '<button class="acc-btn" type="button">' + icon('planet') + '<span>' + esc(g.lesson) + '<br><span class="acc-count">ส่งแล้ว ' + sent + '/' + g.items.length + '</span></span>' + icon('chevron', 'chev') + '</button>' +
          '<div class="acc-body">' + g.items.map(function (it) {
            return '<a class="ws-link' + (it.id === currentId ? ' active' : '') + '" href="#/ws/' + encodeURIComponent(it.id) + '">' +
              '<span class="dot ' + it.state + '" title="' + UI.STATE_TEXT[it.state] + '"></span><span style="flex:1">' + esc(it.title) + '</span>' +
              (it.required ? '<span class="badge-req">บังคับ</span>' : '') + '</a>';
          }).join('') + '</div></div>';
      }).join('');
  }

  function renderWorksheets(id) {
    var items = works();
    if (!items.length) {
      main.innerHTML = '<div class="view stack">' + termBarHTML() + '<div class="card empty">' + icon('moon') + '<h2>ยังไม่มีใบงาน</h2><p>ครูยังไม่ได้มอบหมายใบงานในรายวิชานี้</p></div></div>';
      return;
    }
    var current = items.filter(function (i) { return i.id === id; })[0];
    main.innerHTML = '<div class="view"><div class="ws-layout">' +
      '<aside class="ws-sidebar" id="wsSidebar">' + sidebarHTML(id) + '</aside><div class="ws-overlay" id="wsOverlay"></div>' +
      '<section class="ws-main" id="wsMain"></section></div></div>';

    var sb = $('#wsSidebar'), ov = $('#wsOverlay');
    var closeSb = function () { sb.classList.remove('open'); ov.classList.remove('open'); };
    ov.onclick = closeSb;
    sb.addEventListener('click', function (e) {
      var accBtn = e.target.closest('.acc-btn');
      if (accBtn) {
        var acc = accBtn.parentElement;
        acc.classList.toggle('open');
        state.openLessons[acc.dataset.lesson] = acc.classList.contains('open');
      }
      if (e.target.closest('[data-close-sidebar]') || e.target.closest('.ws-link')) closeSb();
    });

    var mainEl = $('#wsMain');
    var toggleBtn = '<button class="btn btn-sm ws-toggle" id="openSb">' + icon('menu') + ' รายการใบงาน</button>';
    if (!current) {
      var next = items.filter(function (i) { return i.state === 'todo' || i.state === 'overdue'; })[0];
      mainEl.innerHTML = '<div class="row" style="margin-bottom:12px">' + toggleBtn + '</div>' +
        '<div class="card empty">' + icon('telescope') + '<h2>เลือกใบงานจากแผนที่ภารกิจ</h2>' +
        '<p>ใบงานแบ่งตามบทเรียน จุดสีบอกสถานะ: <span style="color:var(--ok)">●</span> ส่งแล้ว <span style="color:var(--late)">●</span> ส่งช้า <span style="color:var(--todo)">●</span> ยังไม่ส่ง <span style="color:var(--over)">●</span> เลยกำหนด</p>' +
        (next ? '<a class="btn btn-primary" href="#/ws/' + encodeURIComponent(next.id) + '">' + icon('rocket') + ' เริ่มภารกิจถัดไป: ' + esc(next.title) + '</a>' : '') + '</div>';
      wireSidebarToggle();
      return;
    }

    mainEl.innerHTML =
      '<div class="ws-head"><div class="row" style="margin-bottom:8px">' + toggleBtn + '<span class="muted small">' + esc(current.lesson) + '</span></div>' +
      '<div class="row-between"><h1 style="margin:0">' + esc(current.title) + '</h1>' + (current.required ? '<span class="badge-req">บังคับส่ง (ค้างส่ง = ร)</span>' : '') + '</div>' +
      '<div class="task-meta" id="wsMeta" style="margin-top:6px">' + UI.stateChip(current.state) +
      '<span>' + icon('clock') + ' ' + (current.due ? 'กำหนดส่ง ' + UI.fmtDate(current.due) + ' (' + UI.relDue(current.due) + ')' : 'ไม่มีกำหนดส่ง') + '</span>' +
      '<span>' + icon('star') + ' คะแนนเต็ม ' + current.full + '</span></div>' +
      (UI.parseVideos(current.videos).length ? '<button class="btn btn-sm btn-gold vbtn" id="btnVideo">▶ วิดีโออธิบายใบงาน' +
        (UI.parseVideos(current.videos).length > 1 ? ' (' + UI.parseVideos(current.videos).length + ' คลิป)' : '') + '</button>' : '') + '</div>' +
      '<div class="ws-frame-wrap"><iframe class="ws-frame" id="wsFrame" title="' + esc(current.title) + '"></iframe>' +
      '<div class="ws-loading" id="wsLoading"><div><div class="orbit"><i></i></div><p class="muted small">กำลังโหลดใบงาน...</p></div></div></div>' +
      '<div class="ws-toolbar" id="wsToolbar"><span class="muted small">กำลังเตรียมภารกิจ...</span></div>';
    wireSidebarToggle();
    if ($('#btnVideo')) $('#btnVideo').onclick = function () { videoDock(current); };
    if (state.dock && state.dock.dataset.ws !== current.id) closeDock();
    openWorksheet(current);
  }

  /* ---------- วิดีโออธิบายใบงาน: หน้าต่างลอย (คอม/iPad ลากย้าย/ขยายได้ · มือถือยึดด้านบน ย่อเก็บได้) ---------- */
  function closeDock() { if (state.dock) { state.dock.remove(); state.dock = null; } }
  function videoDock(item) {
    var clips = UI.parseVideos(item.videos);
    if (!clips.length) return;
    if (state.dock && state.dock.dataset.ws === item.id) { state.dock.classList.remove('min'); return; }
    closeDock();
    var d = document.createElement('div');
    d.className = 'vdock'; d.dataset.ws = item.id;
    d.innerHTML = '<div class="vd-head" id="vdHead"><span class="vd-grip">⠿</span><b>' + esc(item.title) + '</b><span class="spacer"></span>' +
      '<button class="vd-btn" id="vdMin" title="ย่อ/ขยาย" aria-label="ย่อหรือขยาย">—</button>' +
      '<button class="vd-btn vd-big" id="vdBig" title="ขยายหน้าต่าง" aria-label="ขยายหน้าต่าง">⤢</button>' +
      '<button class="vd-btn" id="vdClose" title="ปิด" aria-label="ปิด">✕</button></div>' +
      '<div class="vd-body">' +
      (clips.length > 1 ? '<div class="vd-tabs">' + clips.map(function (c, i) { return '<button data-clip="' + i + '">' + esc(c.title) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="vd-frame"><iframe id="vdFrame" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="วิดีโออธิบายใบงาน"></iframe></div>' +
      '<div class="vd-marks" id="vdMarks"></div></div>';
    document.body.appendChild(d);
    state.dock = d;
    var cur = 0;
    function show(i, sec, play) {
      cur = i;
      var c = clips[i];
      $('#vdFrame').src = UI.seekUrl(c.media.embed, sec || 0, !!play);
      $$('.vd-tabs [data-clip]', d).forEach(function (b) { b.classList.toggle('active', +b.dataset.clip === i); });
      $('#vdMarks').innerHTML = c.marks.length ? '<span class="small muted">ข้ามไป:</span>' + c.marks.map(function (m) {
        return '<button data-t="' + m.t + '"><b>' + UI.fmtSec(m.t) + '</b> ' + esc(m.label) + '</button>';
      }).join('') : '';
    }
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-clip],[data-t]');
      if (!b) return;
      if (b.dataset.clip) show(+b.dataset.clip, 0, true); else show(cur, +b.dataset.t, true);
    });
    $('#vdClose').onclick = closeDock;
    $('#vdMin').onclick = function () { d.classList.toggle('min'); };
    $('#vdBig').onclick = function () { d.classList.toggle('big'); d.style.left = d.style.top = ''; };
    // ลากย้ายจากแถบหัว (เฉพาะจอที่ไม่ใช่มือถือ)
    var head = $('#vdHead'), sx, sy, ox, oy, drag = false;
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button') || window.innerWidth <= 720) return;
      var r = d.getBoundingClientRect();
      drag = true; sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      d.classList.add('dragging'); head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = Math.max(4, Math.min(window.innerWidth - d.offsetWidth - 4, ox + e.clientX - sx));
      var y = Math.max(4, Math.min(window.innerHeight - 60, oy + e.clientY - sy));
      d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.right = 'auto'; d.style.bottom = 'auto';
    });
    head.addEventListener('pointerup', function () { drag = false; d.classList.remove('dragging'); });
    // หมุนจอ/ย่อหน้าต่าง: ถ้าหน้าต่างวิดีโอหลุดขอบ ให้กลับไปมุมขวาล่าง
    var onResize = function () {
      if (!d.isConnected) return window.removeEventListener('resize', onResize);
      var r = d.getBoundingClientRect();
      if (r.right > window.innerWidth || r.bottom > window.innerHeight || window.innerWidth <= 720) { d.style.left = d.style.top = d.style.right = d.style.bottom = ''; }
    };
    window.addEventListener('resize', onResize);
    show(0, 0, true);
  }

  function wireSidebarToggle() {
    var b = $('#openSb');
    if (b) b.onclick = function () { $('#wsSidebar').classList.add('open'); $('#wsOverlay').classList.add('open'); };
  }

  async function openWorksheet(item) {
    var ws = state.ws = { id: item.id, item: item, data: null, frameReady: false, initSent: false, locked: false };
    var frame = $('#wsFrame');
    frame.src = 'worksheets/' + encodeURIComponent(item.file) + '?v=' + encodeURIComponent(CFG.VERSION);
    try {
      ws.data = await API.call('worksheet', { assignmentId: item.id });
      if (state.ws !== ws) return;
      maybeInit(ws);
    } catch (e) {
      if (state.ws !== ws) return;
      $('#wsToolbar').innerHTML = '<div class="alert">' + icon('alert') + '<div>' + esc(e.message) + '</div></div>';
      $('#wsLoading').remove();
    }
  }

  function maybeInit(ws) {
    if (!ws.frameReady || !ws.data || ws.initSent) return;
    ws.initSent = true;
    var sub = ws.data.submission;
    ws.locked = !!sub;
    var od = ws.data.draft;
    postToFrame({
      type: 'lms:init', studentId: state.student.id, assignmentId: ws.id, locked: ws.locked,
      answers: sub ? sub.answers : null, title: ws.item.title,
      onlineDraft: od ? { answers: od.answers, at: Date.parse(od.savedAt) } : null
    });
    clearInterval(state.syncTimer);
    if (!ws.locked) state.syncTimer = setInterval(function () { if (ws.dirty) syncDraft(ws, false); }, 120000);
    var ld = $('#wsLoading');
    if (ld) ld.remove();
    renderToolbar(ws);
  }

  function renderToolbar(ws, draftAt) {
    var tb = $('#wsToolbar');
    if (!tb) return;
    var sub = ws.data.submission;
    if (sub) {
      var scoreTxt = sub.needsReview ? '<span class="chip review">รอครูตรวจส่วนอัตนัย</span>' :
        '<span>คะแนน <b style="color:var(--gold);font-size:1.15rem">' + sub.score + '</b> / ' + ws.item.full + '</span>';
      tb.innerHTML = icon('lock') + '<span><b>ส่งแล้ว</b> · ' + esc(UI.fmtDate(sub.submittedAt)) + '</span>' +
        '<span class="chip ' + (sub.status === 'ส่งช้า' ? 'late' : 'done') + '">' + esc(sub.status) + '</span>' + scoreTxt +
        '<span class="spacer"></span><span class="small muted">ล็อกคำตอบแล้ว แก้ไขไม่ได้</span>';
      return;
    }
    tb.innerHTML = '<button class="btn btn-sm" id="btnDraft">' + icon('save') + ' บันทึกฉบับร่าง</button>' +
      '<span class="draft-note" id="draftNote">' + (draftAt ? 'ร่างล่าสุด ' + UI.fmtTime(new Date(draftAt).toISOString()) : 'บันทึกร่างอัตโนมัติ (ในเครื่อง + ออนไลน์ทุก 2 นาที)') + '</span>' +
      '<span class="spacer"></span><button class="btn btn-primary" id="btnSubmit">' + icon('send') + ' ส่งงาน</button>';
    $('#btnDraft').onclick = function () { postToFrame({ type: 'lms:saveDraft' }); };
    $('#btnSubmit').onclick = function () { submitWorksheet(ws); };
  }

  /** ส่งฉบับร่างขึ้นแท็บ 7_Drafts (เงียบ ๆ ไม่รบกวนนักเรียน ยกเว้นกดปุ่มเอง) */
  async function syncDraft(ws, manual) {
    if (ws.locked || ws.syncing || !ws.lastAnswers || !Object.keys(ws.lastAnswers).length) {
      if (manual && ws.lastAnswers && !Object.keys(ws.lastAnswers).length) UI.toast('ยังไม่มีคำตอบให้บันทึก', 'err');
      return;
    }
    ws.syncing = true;
    ws.dirty = false;
    try {
      var sending = JSON.stringify(ws.lastAnswers);
      var r = await API.call('saveDraft', { assignmentId: ws.id, answers: ws.lastAnswers }, { retries: manual ? 2 : 0 });
      ws.syncedJSON = sending;
      if (r.submitted) { UI.toast('ใบงานนี้ส่งแล้ว', 'err'); await refresh().catch(function () {}); if (state.ws === ws) route(); return; }
      var n = $('#draftNote');
      if (n && state.ws === ws) n.textContent = '☁️ บันทึกร่างออนไลน์ ' + UI.fmtTime(r.savedAt);
      if (manual) UI.toast('บันทึกฉบับร่างแล้ว (ในเครื่อง + ออนไลน์)', 'ok');
    } catch (e) {
      ws.dirty = true;
      if (manual) UI.toast('บันทึกในเครื่องแล้ว แต่ส่งร่างขึ้นออนไลน์ไม่สำเร็จ: ' + e.message, 'err');
    } finally {
      ws.syncing = false;
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden' && state.ws && state.ws.dirty) syncDraft(state.ws, false);
  });

  function postToFrame(msg) {
    var f = $('#wsFrame');
    if (f && f.contentWindow) f.contentWindow.postMessage(msg, location.origin);
  }

  function askFrame(type) {
    return new Promise(function (resolve, reject) {
      var reqId = Math.random().toString(36).slice(2);
      state.pending[reqId] = resolve;
      postToFrame({ type: type, reqId: reqId });
      setTimeout(function () {
        if (state.pending[reqId]) { delete state.pending[reqId]; reject(new Error('ใบงานไม่ตอบสนอง กรุณาโหลดหน้าใหม่')); }
      }, 5000);
    });
  }

  async function submitWorksheet(ws) {
    var btn = $('#btnSubmit');
    try {
      var res = await askFrame('lms:collect');
      var answers = res.answers || {};
      if (!Object.keys(answers).length) return UI.toast('ยังไม่ได้ตอบคำถามเลย', 'err');
      var warn = res.unanswered && res.unanswered.length ?
        '<div class="alert warn" style="margin-bottom:12px">' + icon('alert') + '<div>ยังไม่ได้ตอบ ' + res.unanswered.length + ' ข้อ: ' +
        esc(res.unanswered.slice(0, 8).join(', ')) + (res.unanswered.length > 8 ? ' ...' : '') + '</div></div>' : '';
      var late = ws.item.due && new Date(ws.item.due) < new Date();
      var ok = await UI.confirm('ยืนยันการส่งงาน?', warn +
        '<p>เมื่อส่งแล้ว <b>จะแก้ไขคำตอบไม่ได้อีก</b></p>' +
        (late ? '<p style="color:var(--late)">' + icon('clock') + ' เลยกำหนดส่งแล้ว ระบบจะบันทึกเป็น "ส่งช้า"</p>' : ''),
        'ส่งงานเลย', 'btn-gold');
      if (!ok) return;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> กำลังส่ง...';
      var r = await API.call('submit', { assignmentId: ws.id, answers: answers }, {
        onRetry: function (n) { btn.innerHTML = '<span class="spinner"></span> คิวแน่น กำลังลองใหม่ (' + n + ')...'; }
      });
      postToFrame({ type: 'lms:clearDraft' });
      clearInterval(state.syncTimer);
      ws.dirty = false;
      ws.data.submission = {
        status: r.status, submittedAt: r.submittedAt, answers: answers,
        score: Math.min(r.autoScore, r.full), reviewed: false, needsReview: r.needsReview
      };
      ws.locked = true;
      postToFrame({ type: 'lms:lock', answers: answers });
      renderToolbar(ws);
      await refresh().catch(function () {});
      if (state.ws === ws) {
        $('#wsSidebar').innerHTML = sidebarHTML(ws.id);
        var cur = state.report.items.filter(function (i) { return i.id === ws.id; })[0];
        if (cur) $('#wsMeta').firstElementChild.outerHTML = UI.stateChip(cur.state);
      }
      UI.modal({
        title: '🚀 ส่งภารกิจสำเร็จ!',
        html: '<div class="success-orb">' + icon('check') + '</div><p style="text-align:center">สถานะ: <b>' + esc(r.status) + '</b><br>' +
          (r.needsReview ? 'คะแนนส่วนปรนัย ' + r.autoScore + ' คะแนน · ส่วนอัตนัยรอครูตรวจ' : 'คะแนนที่ได้ <b style="color:var(--gold);font-size:1.3rem">' + Math.min(r.autoScore, r.full) + '</b> / ' + r.full) + '</p>',
        actions: [{ label: 'ดูภารกิจอื่น', cls: 'btn-primary', value: true }]
      });
    } catch (e) {
      if (e.code === 'ALREADY_SUBMITTED') {
        UI.toast('ใบงานนี้ส่งไปแล้ว กำลังโหลดคำตอบที่ส่ง', 'err');
        postToFrame({ type: 'lms:clearDraft' });
        await refresh().catch(function () {});
        return route();
      }
      UI.toast(e.message, 'err');
      if (btn) { btn.disabled = false; btn.innerHTML = icon('send') + ' ส่งงาน'; }
    }
  }

  // รับข้อความจากใบงาน (iframe) ผ่าน lms-sdk.js
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var f = $('#wsFrame');
    if (!f || e.source !== f.contentWindow) return;
    var m = e.data || {}, ws = state.ws;
    if (!ws) return;
    switch (m.type) {
      case 'lms:ready':
        ws.frameReady = true; ws.initSent = false;
        maybeInit(ws);
        break;
      case 'lms:height':
        f.style.height = Math.max(480, m.h + 8) + 'px';
        break;
      case 'lms:draftSaved':
        if (ws.locked) break;
        ws.lastAnswers = m.answers;
        if (!m.manual && JSON.stringify(m.answers) === ws.syncedJSON) break; // ไม่มีอะไรเปลี่ยนจากที่ขึ้นออนไลน์แล้ว
        ws.dirty = true;
        var n = $('#draftNote');
        if (n && !m.manual) n.textContent = 'ร่างในเครื่อง ' + UI.fmtTime(new Date(m.at).toISOString()) + ' (ขึ้นออนไลน์ทุก 2 นาที)';
        if (m.manual) syncDraft(ws, true);
        break;
      case 'lms:draftLoaded':
        UI.toast(m.source === 'online' ? 'กู้คืนฉบับร่างจากออนไลน์แล้ว' : 'กู้คืนฉบับร่างล่าสุดแล้ว', 'ok');
        renderToolbar(ws, m.at);
        break;
      case 'lms:answers':
        if (state.pending[m.reqId]) { state.pending[m.reqId](m); delete state.pending[m.reqId]; }
        break;
    }
  });

  /* ============================ ติดตามงาน ============================ */

  function renderTracker() {
    var rep = state.report, f = state.trackerFilter;
    var filters = [['all', 'ทั้งหมด'], ['todo', 'ยังไม่ส่ง'], ['overdue', 'เลยกำหนด'], ['sent', 'ส่งแล้ว']];
    var match = function (it) {
      if (f === 'all') return true;
      if (f === 'sent') return it.state === 'done' || it.state === 'late';
      return it.state === f;
    };
    var groups = lessonsOf(works(rep).filter(match));
    main.innerHTML = '<div class="view stack">' + termBarHTML() +
      '<div class="row-between"><div><p class="eyebrow">Mission Control · ' + termLabel() + '</p><h1 style="margin:0">ติดตามงาน ' + esc(state.student.room) + '</h1></div>' +
      '<button class="btn btn-sm" id="btnRefresh">' + icon('refresh') + ' อัปเดต</button></div>' +
      '<div class="card">' + missionHTML(rep) + '</div>' +
      '<div class="filters">' + filters.map(function (x) {
        return '<button class="filter-btn' + (x[0] === f ? ' active' : '') + '" data-f="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      (groups.length ? groups.map(function (g) {
        return '<div><div class="lesson-head">' + icon('planet') + esc(g.lesson) + '</div><div class="task-list">' + g.items.map(taskHTML).join('') + '</div></div>';
      }).join('') : '<div class="card empty">' + icon('star') + '<p>ไม่มีรายการในหมวดนี้</p></div>') +
      '</div>';
    $$('.filter-btn').forEach(function (b) { b.onclick = function () { state.trackerFilter = b.dataset.f; renderTracker(); }; });
    $('#btnRefresh').onclick = async function () {
      this.disabled = true;
      try { await refresh(); renderTracker(); UI.toast('อัปเดตแล้ว', 'ok'); } catch (e) { UI.toast(e.message, 'err'); this.disabled = false; }
    };
  }

  /* ============================ ผลการเรียน ============================ */

  async function renderGrades() {
    main.innerHTML = UI.loadingHTML('กำลังคำนวณวงโคจรคะแนน...');
    try { await refresh(); } catch (e) { UI.toast(e.message, 'err'); }
    if (!state.report) return noTermHTMLRender();
    var rep = state.report, isR = rep.grade === 'ร', W = rep.weighted;
    var CAT_LABEL = { pre: 'ก่อนกลางภาค', mid: 'สอบกลางภาค', post: 'หลังกลางภาค', final: 'สอบปลายภาค', trait: 'จิตพิสัย/คุณลักษณะ', bonus: 'คะแนนพิเศษ' };
    var CAT_ORDER = ['pre', 'mid', 'post', 'final', 'bonus', 'trait'];
    function chipOf(it) {
      if (it.offline) return it.score === null ? '<span class="chip todo">รอประกาศคะแนน</span>' : '<span class="chip done">ประกาศคะแนนแล้ว</span>';
      return UI.stateChip(it.state) + (it.pendingReview ? ' <span class="chip review">รอครูตรวจ</span>' : '');
    }
    function rowOf(it) {
      return '<tr><td>' + esc(it.title) + (it.required ? ' <span class="badge-req">บังคับ</span>' : '') + '<br>' + chipOf(it) + '</td>' +
        '<td class="num">' + (it.score === null ? '-' : it.score) +
          (it.rawFull && it.rawScore !== undefined ? '<br><small class="muted">(' + it.rawScore + '/' + it.rawFull + ')</small>' : '') +
        '</td><td class="num">' + it.full + '</td></tr>';
    }
    var detail;
    if (W) {
      // จัดกลุ่มตามหมวดคะแนน
      detail = CAT_ORDER.map(function (k) {
        var list = rep.items.filter(function (i) { return i.cat === k; });
        if (!list.length) return '';
        var c = (rep.cats || []).filter(function (x) { return x.key === k; })[0];
        var head = c ? CAT_LABEL[k] + ' <span class="muted small">(สัดส่วน ' + c.weight + ' คะแนน)</span>' :
          k === 'trait' ? CAT_LABEL[k] + ' <span class="muted small">(ไม่นำมาคิดเกรด)</span>' : CAT_LABEL[k] + ' <span class="muted small">(บวกเพิ่ม)</span>';
        return '<tr class="cat-row"><td colspan="3">' + head + '</td></tr>' + list.map(rowOf).join('');
      }).join('');
    } else {
      detail = '<tr><td>คะแนนเช็คชื่อ (มา ' + rep.attendance.attended + '/' + rep.attendance.issued + ' คาบ)</td><td class="num">' + rep.attendance.score + '</td><td class="num">' + rep.attendance.max + '</td></tr>' +
        rep.items.map(rowOf).join('');
    }
    var catCard = !W ? '' : '<div class="card"><div class="card-title">' + icon('trophy') + '<h3>คะแนนตามสัดส่วน</h3></div>' +
      '<div class="cat-grid">' + rep.cats.filter(function (c) { return c.weight; }).map(function (c) {
        var pct = c.active ? Math.min(100, c.score / c.weight * 100) : 0;
        return '<div class="cat-tile' + (c.active ? '' : ' wait') + '"><small>' + esc(c.label) + '</small>' +
          '<b>' + (c.active ? c.score : '-') + ' <span>/ ' + c.weight + '</span></b>' +
          '<div class="cat-bar"><i style="width:' + pct + '%"></i></div>' +
          '<small class="muted">' + (c.active ? 'ได้ ' + c.earned + ' จาก ' + c.full + ' คะแนน' : 'ยังไม่มีคะแนน') + '</small></div>';
      }).join('') + '</div>' +
      (rep.bonus ? '<p class="small" style="margin-top:10px">' + icon('sparkle') + ' คะแนนพิเศษ +' + rep.bonus + '</p>' : '') + '</div>';
    var att = rep.attendance;
    main.innerHTML = '<div class="view stack">' + termBarHTML() +
      '<div><p class="eyebrow">Report Card · ' + termLabel() + '</p><h1>ผลการเรียน</h1></div>' +
      (isR ? '<div class="alert">' + icon('alert') + '<div><b>ผลการเรียน "ร" — ยังส่งงานบังคับไม่ครบ</b><br>ส่งงานต่อไปนี้เพื่อปลดล็อกเกรด (ส่งช้าได้):<br>' +
        rep.missingRequired.map(function (m) { return '<a href="#/ws/' + encodeURIComponent(m.id) + '">→ ' + esc(m.title) + '</a>'; }).join('<br>') +
        '<br><span class="small">ถ้าส่งครบ เกรดตามคะแนนปัจจุบันคือ ' + esc(rep.rawGrade) + '</span></div></div>' : '') +
      '<div class="card card-glow"><div class="grade-wrap">' +
      '<div class="grade-box"><div class="grade-ring" style="--p:' + Math.min(100, rep.percent) + '"></div>' +
      '<div class="grade-center"><div><div class="muted small">เกรดสุทธิ</div><div class="grade-value' + (isR ? ' r' : '') + '">' + esc(rep.grade) + '</div>' +
      '<div class="mono" style="color:var(--nebula)">' + (rep.percentRounded !== undefined ? rep.percentRounded : rep.percent.toFixed(2)) + '%</div></div></div></div>' +
      '<div><h2>คะแนนสะสม ' + (rep.totalRounded !== undefined ? rep.totalRounded : rep.total) + ' / ' + rep.max +
        (rep.totalRounded !== undefined && rep.total !== rep.totalRounded ? ' <small class="muted" style="font-size:.6em">(' + rep.total + ' ปัด .5 ขึ้น)</small>' : '') + '</h2>' +
      (W && rep.max < 100 ? '<p class="small" style="color:var(--gold)">คิดจากส่วนที่มีคะแนนแล้ว ' + rep.max + ' จาก 100 คะแนน · ส่วนที่ยังไม่ประกาศ (เช่น สอบ) ยังไม่นำมาคิด</p>' : '') +
      '<p class="muted small">เกณฑ์: 80↑=4 · 75=3.5 · 70=3 · 65=2.5 · 60=2 · 55=1.5 · 50=1 · ต่ำกว่า 50=0</p>' +
      '<div class="grid grid-2"><div class="tile" style="padding:14px"><small>' + (W ? 'การเข้าเรียน' : 'เช็คชื่อ') + '</small><b>' +
        (W ? att.percent.toFixed(0) + '%' : att.score + ' / ' + att.max) + '</b><small>มา ' + att.attended + '/' + att.issued + ' คาบ</small></div>' +
      '<div class="tile" style="padding:14px"><small>ใบงานที่ส่ง</small><b>' + (rep.counts.done + rep.counts.late) + ' / ' + rep.counts.all + '</b><small>ส่งช้า ' + rep.counts.late + ' · ค้าง ' + (rep.counts.todo + rep.counts.overdue) + '</small></div></div></div>' +
      '</div></div>' + catCard +
      '<div class="card"><div class="card-title">' + icon('list') + '<h3>รายละเอียดคะแนน</h3></div>' +
      '<table class="score-table"><thead><tr><th>รายการ</th><th class="num">ได้</th><th class="num">เต็ม</th></tr></thead><tbody>' +
      detail + '</tbody>' + (W ? '' : '<tfoot><tr><td>รวม</td><td class="num">' + rep.total + '</td><td class="num">' + rep.max + '</td></tr></tfoot>') + '</table>' +
      '<p class="small muted" style="margin-top:10px">ใบงานที่ยังไม่ส่งนับเป็น 0 คะแนน · คะแนนงานที่ "รอครูตรวจ" อาจเปลี่ยนแปลง' +
        (W ? ' · คะแนนแต่ละหมวดย่อ/ขยายตามสัดส่วน (เช่น ได้ 8 จาก 10 ในหมวด 30 คะแนน = 24)' : '') +
        ' · ตัวเลขในวงเล็บ = คะแนนตามจำนวนข้อจริง · คะแนนรวมปัดเศษ .5 ขึ้นครั้งเดียวก่อนตัดเกรด</p></div>' +
      '</div>';
  }

  boot();
})();
