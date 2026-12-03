/**
 * mock-api.js — โหมดทดลอง: รัน Backend จริง (Code.gs) บนเบราว์เซอร์ด้วยฐานข้อมูลจำลองใน localStorage
 * ใช้ดูหน้าตาและทดสอบระบบได้ก่อนติดตั้ง LINE/Google  (รหัสครูโหมดทดลอง = demo)
 * ล้างข้อมูลจำลอง: เปิด index.html?mock=1&reset=1
 */
(function () {
  'use strict';
  var KEY = 'astrolms-mock-db-v3';
  if (/[?&]reset=1/.test(location.search)) {
    localStorage.removeItem(KEY);
    localStorage.removeItem('astrolms-mock-uid');
  }
  var env = createGasEnv({
    props: { DEV_MODE: 'true', ADMIN_KEY: 'demo', LINE_CHANNEL_ID: 'mock' },
    load: function () { return localStorage.getItem(KEY); },
    persist: function (s) { try { localStorage.setItem(KEY, s); } catch (e) { console.warn(e); } }
  });
  var be = createMockBackend(env);

  if (!env._hasData()) {
    be.setup();
    // โหมดทดลอง: เปิดทั้ง 2 ภาคเรียน ให้เห็นแท็บเทอม (ของจริงเทอม A2 เริ่มต้นแบบปิด)
    be.handle({ action: 'saveTerm', adminKey: 'demo', payload: { id: 'A2', open: true } });
    var ss = env.SpreadsheetApp.getActiveSpreadsheet();
    var stu = ss.getSheetByName('1_Students');
    var names = ['นางสาวกานต์ธิดา ศรีสุข', 'นางสาวขวัญข้าว ใจดี', 'นางสาวจิราพร แสงทอง', 'นางสาวชนิดา มีสุข',
      'นางสาวฐิติมา ดวงดาว', 'นางสาวณัฐชา ฟ้าใส'];
    names.forEach(function (n, i) { stu.appendRow([i + 3, String(10003 + i), n, 'ม.6/1', '']); });
    stu.appendRow([2, '10042', 'นางสาวพิมพ์ชนก ทางช้างเผือก', 'ม.6/2', '']);
    var now = Date.now();
    be.handle({ action: 'saveAssignment', adminKey: 'demo', payload: {
      id: 'ws00', term: 'A1', lesson: 'บทที่ 1 เอกภพและกาแล็กซี', title: 'ใบงาน 0 สำรวจความรู้เดิม', file: '_template.html',
      full: 5, required: true, due: { default: new Date(now - 3 * 864e5).toISOString().slice(0, 10) + ' 16:30' }
    } });
    // ย้าย ws00 ขึ้นแถวแรกให้อยู่บทแรก
    var asg = ss.getSheetByName('4_Assignments');
    var v = asg.getDataRange().getValues();
    var head = v.shift(), last = v.pop();
    asg.clearContents();
    asg.getRange(1, 1, v.length + 2, head.length).setValues([head, last].concat(v));
    var codes = ss.getSheetByName('2_CheckIn_Codes');
    codes.appendRow(['PAST1', 'ม.6/1', 'คาบที่ผ่านมา', new Date(now - 7 * 864e5), new Date(now - 7 * 864e5 + 9e5), 'ปิด']);
    codes.appendRow(['STAR5', 'ม.6/1', 'คาบสาธิต (โหมดทดลอง)', new Date(now - 6e4), new Date(now + 365 * 864e5), 'เปิด']);
    // นักเรียนตัวอย่างคนอื่นส่งงานแล้วบางส่วน
    ['10003', '10004', '10005'].forEach(function (id, i) {
      be.handle({ action: 'bind', idToken: 'dev:seed' + i, payload: { studentId: id } });
      be.handle({ action: 'checkIn', idToken: 'dev:seed' + i, payload: { code: 'STAR5' } });
      be.handle({ action: 'submit', idToken: 'dev:seed' + i, payload: { assignmentId: 'ws01', answers: {
        q1: 'true', q2: i ? 'false' : 'true', q3: 'b', q4: 'b', q5: ['a', 'c'], q6: String(13 + i), sim1: { alt: 30 + i * 3, az: 225 - i * 10 },
        q8: 'เพราะมุมเงยของดาวเหนือมีค่าประมาณเท่ากับละติจูดของผู้สังเกต' } } });
    });
    // นักเรียนที่ทำค้างไว้แต่ยังไม่ได้ส่ง (มีฉบับร่างออนไลน์ในแท็บ 7_Drafts) → ครูลองกด "ส่งแทน" ได้
    be.handle({ action: 'bind', idToken: 'dev:seed9', payload: { studentId: '10006' } });
    be.handle({ action: 'saveDraft', idToken: 'dev:seed9', payload: { assignmentId: 'ws01', answers: {
      q1: 'true', q2: 'false', q3: 'b', q4: 'd', q5: ['a', 'c'], q6: '13.5' } } });
    // คะแนนสอบ (คะแนนนอกระบบ ไม่มีไฟล์ใบงาน) → ขึ้นเฉพาะหน้าผลการเรียน
    be.handle({ action: 'saveAssignment', adminKey: 'demo', payload: { id: 'exam-mid', term: 'A1', cat: 'mid', title: 'สอบกลางภาค', file: '', full: 30 } });
    be.handle({ action: 'saveAssignment', adminKey: 'demo', payload: { id: 'exam-fin', term: 'A1', cat: 'final', title: 'สอบปลายภาค', file: '', full: 40 } });
    be.handle({ action: 'importScores', adminKey: 'demo', payload: { assignmentId: 'exam-mid', lines: [['10001', '24'], ['10002', '27.5'], ['10003', '18']] } });
  }

  window.MockAPI = {
    handle: function (req) { env._reload(); return be.handle(req); },
    reset: function () { localStorage.removeItem(KEY); localStorage.removeItem('astrolms-mock-uid'); location.reload(); }
  };
})();
