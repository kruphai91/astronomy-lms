/**
 * lms-sdk.js — สคริปต์กลางสำหรับไฟล์ใบงาน (worksheets/*.html)
 * ----------------------------------------------------------------------------
 * ใบงานแต่ละไฟล์ถูกเปิดใน <iframe> ของเว็บหลัก → CSS/JS ของแต่ละใบงานไม่ตีกัน
 * SDK นี้ทำหน้าที่
 *   1) เก็บคำตอบจากทุก element ที่มี data-q="ชื่อข้อ"  (radio, checkbox, text, number, select, textarea)
 *   2) บันทึกฉบับร่างลง localStorage อัตโนมัติ + เมื่อกดปุ่ม "บันทึกฉบับร่าง"
 *      (เว็บหลักนำร่างไปบันทึกออนไลน์ที่แท็บ 7_Drafts ทุก 2 นาที / เมื่อกดปุ่ม)
 *   3) ล็อกใบงาน (Read-Only) หลังส่งงาน
 *   4) ปรับความสูง iframe อัตโนมัติ
 *
 * คำถามแบบพิเศษ (Simulation, แผนที่ดาว, ลากวาง) ให้ลงทะเบียนเอง:
 *   LMS.register('sim1', {
 *     get: function () { return { alt: 30, az: 225 }; },   // คืนค่า null ถ้ายังไม่ได้ตอบ
 *     set: function (v) { ... },                          // ใช้ตอนกู้ร่าง/แสดงคำตอบที่ส่งแล้ว
 *     disable: function () { ... },                       // ใช้ตอนล็อก
 *     label: 'Simulation ตำแหน่งดาว'
 *   });
 *   และเรียก LMS.changed() ทุกครั้งที่ค่าเปลี่ยน
 * ----------------------------------------------------------------------------
 */
(function () {
  'use strict';
  var inFrame = window.parent && window.parent !== window;
  var custom = {}, lockCbs = [], readyCbs = [];
  var locked = false, ctx = null, lastApplied = null, timer = null;

  function qEls() { return Array.prototype.slice.call(document.querySelectorAll('[data-q]')); }

  function names() {
    var seen = {}, out = [];
    qEls().forEach(function (el) { var n = el.dataset.q; if (!seen[n]) { seen[n] = 1; out.push(n); } });
    Object.keys(custom).forEach(function (n) { if (!seen[n]) { seen[n] = 1; out.push(n); } });
    return out;
  }

  function collect() {
    var out = {};
    qEls().forEach(function (el) {
      var n = el.dataset.q;
      if (el.type === 'radio') { if (el.checked) out[n] = el.value; }
      else if (el.type === 'checkbox') { if (el.checked) (out[n] = out[n] || []).push(el.value); }
      else {
        var v = String(el.value || '').trim();
        if (v !== '') out[n] = v;
      }
    });
    Object.keys(custom).forEach(function (n) {
      try {
        var v = custom[n].get();
        if (v !== null && v !== undefined && v !== '') out[n] = v;
      } catch (e) { console.warn(e); }
    });
    return out;
  }

  function apply(ans) {
    if (!ans) return;
    lastApplied = ans;
    qEls().forEach(function (el) {
      var n = el.dataset.q, v = ans[n];
      if (el.type === 'radio') el.checked = v !== undefined && String(v) === el.value;
      else if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.indexOf(el.value) >= 0;
      else el.value = v === undefined || v === null ? '' : v;
    });
    Object.keys(custom).forEach(function (n) {
      if (ans[n] !== undefined && custom[n].set) { try { custom[n].set(ans[n]); } catch (e) { console.warn(e); } }
    });
    document.dispatchEvent(new CustomEvent('lms:restored', { detail: ans }));
  }

  function labelOf(n) {
    if (custom[n] && custom[n].label) return custom[n].label;
    var el = document.querySelector('[data-q="' + n + '"]');
    var box = el && el.closest('[data-label]');
    return box ? box.dataset.label : n;
  }

  function unanswered() {
    var got = collect();
    var seen = {};
    return names().filter(function (n) { return !(n in got); }).map(labelOf)
      .filter(function (l) { if (seen[l]) return false; seen[l] = 1; return true; });
  }

  function draftKey() {
    return ctx ? 'astrolms:draft:' + ctx.studentId + ':' + ctx.assignmentId : null;
  }

  function saveDraft(manual) {
    if (locked || !draftKey()) return;
    var at = Date.now();
    try {
      var answers = collect();
      localStorage.setItem(draftKey(), JSON.stringify({ at: at, answers: answers }));
      post('lms:draftSaved', { at: at, manual: !!manual, answers: answers });
      var badge = document.getElementById('lmsPreviewNote');
      if (badge && manual) badge.textContent = 'บันทึกร่างแล้ว ' + new Date(at).toLocaleTimeString('th-TH');
    } catch (e) { console.warn('draft save failed', e); }
  }

  function loadDraft() {
    try { return JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch (e) { return null; }
  }

  function changed() {
    if (locked) return;
    clearTimeout(timer);
    timer = setTimeout(function () { saveDraft(false); }, 700);
  }

  function lock(ans) {
    if (ans) apply(ans);
    locked = true;
    qEls().forEach(function (el) { el.disabled = true; el.readOnly = true; });
    Object.keys(custom).forEach(function (n) { if (custom[n].disable) custom[n].disable(); });
    document.body.classList.add('lms-locked');
    if (!document.getElementById('lmsLockBanner')) {
      var b = document.createElement('div');
      b.id = 'lmsLockBanner';
      b.className = 'lms-lock-banner';
      b.textContent = '🔒 ส่งงานแล้ว — แสดงคำตอบที่ส่ง (แก้ไขไม่ได้)';
      document.body.insertBefore(b, document.body.firstChild);
    }
    lockCbs.forEach(function (cb) { try { cb(); } catch (e) { console.warn(e); } });
    sendHeight();
  }

  function post(type, data) {
    if (!inFrame) return;
    var m = data || {};
    m.type = type;
    window.parent.postMessage(m, location.origin);
  }

  var lastH = 0;
  function sendHeight() {
    // วัดจากเนื้อหา body (ไม่ใช่ความสูง viewport) เพื่อไม่ให้ iframe ยืดขึ้นเรื่อย ๆ
    var b = document.body, cs = getComputedStyle(b);
    var h = Math.ceil(b.getBoundingClientRect().bottom + window.scrollY + parseFloat(cs.marginBottom || 0));
    if (Math.abs(h - lastH) > 2) { lastH = h; post('lms:height', { h: h }); }
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    var m = e.data || {};
    switch (m.type) {
      case 'lms:init':
        ctx = { studentId: m.studentId, assignmentId: m.assignmentId };
        if (m.locked) lock(m.answers);
        else {
          // เลือกฉบับร่างที่ใหม่กว่า ระหว่างในเครื่อง กับ ออนไลน์ (แท็บ 7_Drafts)
          var d = loadDraft(), od = m.onlineDraft, src = 'local';
          if (od && od.answers && Object.keys(od.answers).length && (!d || !d.at || od.at > d.at)) {
            d = { at: od.at, answers: od.answers }; src = 'online';
            try { localStorage.setItem(draftKey(), JSON.stringify(d)); } catch (x) { /* ignore */ }
          }
          if (d && d.answers && Object.keys(d.answers).length) { apply(d.answers); post('lms:draftLoaded', { at: d.at, source: src }); }
        }
        readyCbs.forEach(function (cb) { cb(ctx); });
        sendHeight();
        break;
      case 'lms:collect':
        post('lms:answers', { reqId: m.reqId, answers: collect(), unanswered: unanswered() });
        break;
      case 'lms:saveDraft':
        saveDraft(true);
        break;
      case 'lms:clearDraft':
        try { localStorage.removeItem(draftKey()); } catch (x) { /* ignore */ }
        break;
      case 'lms:lock':
        lock(m.answers);
        break;
    }
  });

  document.addEventListener('input', changed, true);
  document.addEventListener('change', changed, true);

  function start() {
    document.body.classList.add(inFrame ? 'lms-embedded' : 'lms-standalone');
    if (!inFrame) {
      // เปิดไฟล์ใบงานตรง ๆ = โหมดพรีวิวสำหรับครู
      ctx = { studentId: 'preview', assignmentId: document.body.dataset.assignment || location.pathname };
      var bar = document.createElement('div');
      bar.className = 'lms-preview-bar';
      bar.innerHTML = '<b>โหมดพรีวิวใบงาน</b> — นักเรียนต้องเปิดผ่านระบบ LMS จึงจะส่งงานได้ ' +
        '<button type="button" id="lmsPrevDraft">บันทึกร่าง</button> <button type="button" id="lmsPrevShow">ดูคำตอบ (JSON)</button> <span id="lmsPreviewNote"></span>';
      document.body.insertBefore(bar, document.body.firstChild);
      document.getElementById('lmsPrevDraft').onclick = function () { saveDraft(true); };
      document.getElementById('lmsPrevShow').onclick = function () {
        alert(JSON.stringify(collect(), null, 2) + '\n\nยังไม่ได้ตอบ: ' + unanswered().join(', '));
      };
      var d = loadDraft();
      if (d) apply(d.answers);
      readyCbs.forEach(function (cb) { cb(ctx); });
    }
    if (window.ResizeObserver) new ResizeObserver(sendHeight).observe(document.body);
    window.addEventListener('load', sendHeight);
    post('lms:ready');
  }

  window.LMS = {
    register: function (name, api) {
      custom[name] = api;
      if (lastApplied && lastApplied[name] !== undefined && api.set) api.set(lastApplied[name]);
      if (locked && api.disable) api.disable();
    },
    changed: changed,
    onLock: function (cb) { lockCbs.push(cb); if (locked) cb(); },
    onReady: function (cb) { readyCbs.push(cb); if (ctx) cb(ctx); },
    isLocked: function () { return locked; },
    getAnswers: collect,
    resize: sendHeight
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
