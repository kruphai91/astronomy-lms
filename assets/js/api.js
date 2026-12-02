/**
 * api.js — ตัวเชื่อมต่อ Backend (Apps Script) พร้อมระบบลองใหม่อัตโนมัติ
 * ใช้ร่วมกันทั้งหน้านักเรียน (index.html) และหน้าครู (admin.html)
 */
(function () {
  'use strict';
  var CFG = window.LMS_CONFIG;
  var RETRYABLE = { BUSY: 1, NETWORK: 1, SERVER_BUSY: 1 };

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function ApiError(code, message) {
    var e = new Error(message || code);
    e.code = code;
    return e;
  }

  var API = {
    idToken: null,
    adminKey: null,
    mock: !!CFG.MOCK,

    /** เตรียมตัวตน: LIFF (จริง) / dev / โหมดทดลอง */
    init: async function () {
      if (this.mock) {
        var uid = localStorage.getItem('astrolms-mock-uid');
        if (!uid) { uid = 'mock-' + Math.random().toString(36).slice(2, 8); localStorage.setItem('astrolms-mock-uid', uid); }
        this.idToken = 'dev:' + uid;
        return { mode: 'mock' };
      }
      var q = new URLSearchParams(location.search);
      if (CFG.ALLOW_DEV && q.get('dev')) {
        this.idToken = 'dev:' + q.get('dev');
        return { mode: 'dev' };
      }
      if (!window.liff) throw ApiError('NO_LIFF', 'โหลด LINE LIFF ไม่สำเร็จ กรุณาเปิดผ่านแอป LINE');
      await liff.init({ liffId: CFG.LIFF_ID });
      if (!liff.isLoggedIn()) {
        liff.login({ redirectUri: location.href });
        return new Promise(function () {}); // รอเปลี่ยนหน้า
      }
      this.idToken = liff.getIDToken();
      if (!this.idToken) throw ApiError('NO_TOKEN', 'ไม่พบ ID Token — ให้ครูเปิด scope "openid" ในการตั้งค่า LIFF');
      return { mode: 'liff' };
    },

    /** เรียก Backend; ลองใหม่สูงสุด 4 ครั้งแบบหน่วงเวลาเพิ่มขึ้น (กันคิวเต็มตอนส่งพร้อมกัน) */
    call: async function (action, payload, opts) {
      opts = opts || {};
      var retries = opts.retries === undefined ? 4 : opts.retries;
      var body = { action: action, payload: payload || {}, idToken: this.idToken, adminKey: this.adminKey };
      for (var attempt = 0; ; attempt++) {
        try {
          var res = this.mock ? await this._mock(body) : await this._fetch(body);
          if (!res.ok) throw ApiError(res.code || 'ERROR', res.error);
          return res.data;
        } catch (e) {
          if (e.code === 'TOKEN_INVALID' && !this.mock && window.liff && !sessionStorage.getItem('astrolms-relogin')) {
            sessionStorage.setItem('astrolms-relogin', '1');
            try { liff.logout(); } catch (x) { /* ignore */ }
            liff.login({ redirectUri: location.href });
            return new Promise(function () {});
          }
          if (RETRYABLE[e.code] && attempt < retries) {
            var wait = Math.min(8000, 600 * Math.pow(2, attempt)) + Math.random() * 700;
            if (opts.onRetry) opts.onRetry(attempt + 1);
            await sleep(wait);
            continue;
          }
          throw e;
        }
      }
    },

    _fetch: async function (body) {
      var r;
      try {
        r = await fetch(CFG.API_URL, {
          method: 'POST',
          // text/plain เพื่อไม่ให้เบราว์เซอร์ส่ง preflight (Apps Script ไม่รองรับ OPTIONS)
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(body),
          redirect: 'follow'
        });
      } catch (e) {
        throw ApiError('NETWORK', 'เชื่อมต่ออินเทอร์เน็ตไม่ได้ กำลังลองใหม่...');
      }
      var text = await r.text();
      try { sessionStorage.removeItem('astrolms-relogin'); } catch (x) { /* ignore */ }
      try { return JSON.parse(text); } catch (e) {
        // Apps Script ส่ง HTML กลับมาเมื่อมีผู้ใช้พร้อมกันเกินโควตา → ถือว่าลองใหม่ได้
        throw ApiError('SERVER_BUSY', 'เซิร์ฟเวอร์ไม่ว่างชั่วคราว');
      }
    },

    _mock: async function (body) {
      await sleep(120 + Math.random() * 260);
      if (!window.MockAPI) throw ApiError('NO_MOCK', 'ไม่พบไฟล์โหมดทดลอง (mock)');
      return JSON.parse(JSON.stringify(window.MockAPI.handle(body)));
    }
  };

  window.API = API;
})();
