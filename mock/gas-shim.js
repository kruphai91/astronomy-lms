/**
 * gas-shim.js — จำลอง Google Apps Script (SpreadsheetApp, CacheService, LockService ฯลฯ)
 * ใช้สำหรับ "โหมดทดลอง" บนเบราว์เซอร์ และใช้ทดสอบโค้ด Backend ด้วย Node.js
 * ไม่ต้องอัปโหลดไฟล์นี้ขึ้น Apps Script
 */
(function (root) {
  'use strict';

  function createGasEnv(opts) {
    opts = opts || {};
    var store = { sheets: {}, order: [] };
    var props = Object.assign({}, opts.props || {});

    // ---------- โหลด/บันทึก ----------
    function reviver(k, v) {
      return v && typeof v === 'object' && v.__d ? new Date(v.__d) : v;
    }
    function replacer(k, v) {
      var raw = this[k];
      return raw instanceof Date ? { __d: raw.toISOString() } : v;
    }
    var lastRaw = null, cacheMap = {};
    function reload() {
      if (!opts.load) return;
      try {
        var raw = opts.load();
        if (!raw || raw === lastRaw) return;
        var parsed = JSON.parse(raw, reviver);
        store.sheets = (parsed.store || {}).sheets || {};
        store.order = (parsed.store || {}).order || [];
        Object.assign(props, parsed.props || {});
        lastRaw = raw;
        cacheMap = {}; // ข้อมูลเปลี่ยนจากแท็บอื่น → ล้างแคช
      } catch (e) { /* เริ่มใหม่ */ }
    }
    reload();
    function save() {
      if (!opts.persist) return;
      lastRaw = JSON.stringify({ store: store, props: props }, replacer);
      opts.persist(lastRaw);
    }

    // ---------- Range ----------
    function Range(sheet, r, c, nr, nc) {
      this.sheet = sheet; this.r = r; this.c = c; this.nr = nr; this.nc = nc;
    }
    Range.prototype.getValues = function () {
      var d = this.sheet._data(), out = [];
      for (var i = 0; i < this.nr; i++) {
        var row = d[this.r - 1 + i] || [], o = [];
        for (var j = 0; j < this.nc; j++) {
          var v = row[this.c - 1 + j];
          o.push(v === undefined || v === null ? '' : v);
        }
        out.push(o);
      }
      return out;
    };
    Range.prototype.getValue = function () { return this.getValues()[0][0]; };
    Range.prototype.setValues = function (vals) {
      var d = this.sheet._data();
      for (var i = 0; i < vals.length; i++) {
        var ri = this.r - 1 + i;
        while (d.length <= ri) d.push([]);
        for (var j = 0; j < vals[i].length; j++) d[ri][this.c - 1 + j] = vals[i][j];
      }
      save();
      return this;
    };
    Range.prototype.setValue = function (v) { return this.setValues([[v]]); };
    Range.prototype.getRow = function () { return this.r; };
    Range.prototype.getSheet = function () { return this.sheet; };
    ['setNumberFormat', 'setFontWeight', 'setBackground', 'setFontColor', 'setHorizontalAlignment'].forEach(function (m) {
      Range.prototype[m] = function () { return this; };
    });
    Range.prototype.createTextFinder = function (text) {
      var rng = this, entire = false;
      var tf = {
        matchEntireCell: function (b) { entire = b; return tf; },
        matchCase: function () { return tf; },
        findAll: function () {
          var vals = rng.getValues(), out = [], t = String(text).toLowerCase();
          for (var i = 0; i < vals.length; i++) {
            for (var j = 0; j < vals[i].length; j++) {
              var s = String(vals[i][j]).toLowerCase();
              if (entire ? s === t : s.indexOf(t) >= 0) out.push(new Range(rng.sheet, rng.r + i, rng.c + j, 1, 1));
            }
          }
          return out;
        }
      };
      return tf;
    };

    // ---------- Sheet ----------
    function Sheet(name) { this.name = name; }
    Sheet.prototype._data = function () { return store.sheets[this.name]; };
    Sheet.prototype.getName = function () { return this.name; };
    Sheet.prototype.getLastRow = function () {
      var d = this._data(), n = d.length;
      while (n > 0 && (d[n - 1] || []).every(function (v) { return v === '' || v === null || v === undefined; })) n--;
      return n;
    };
    Sheet.prototype.getLastColumn = function () {
      return this._data().reduce(function (m, r) { return Math.max(m, (r || []).length); }, 0);
    };
    Sheet.prototype.getMaxRows = function () { return Math.max(1000, this._data().length); };
    Sheet.prototype.getDataRange = function () {
      return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn()));
    };
    Sheet.prototype.getRange = function (r, c, nr, nc) {
      if (typeof r === 'string') return new Range(this, 1, 1, 1, 1); // A1 notation (ใช้แค่จัดรูปแบบ)
      return new Range(this, r, c, nr || 1, nc || 1);
    };
    Sheet.prototype.appendRow = function (arr) {
      var d = this._data();
      d.length = this.getLastRow();
      d.push(arr.slice());
      save();
      return this;
    };
    Sheet.prototype.deleteRow = function (r) { this._data().splice(r - 1, 1); save(); };
    Sheet.prototype.clearContents = function () { store.sheets[this.name] = []; save(); return this; };
    Sheet.prototype.clear = Sheet.prototype.clearContents;
    Sheet.prototype.setFrozenRows = function () { return this; };

    var spreadsheet = {
      getSheetByName: function (n) { return store.sheets[n] ? new Sheet(n) : null; },
      insertSheet: function (n) {
        if (!store.sheets[n]) { store.sheets[n] = []; store.order.push(n); save(); }
        return new Sheet(n);
      },
      getSheets: function () { return store.order.map(function (n) { return new Sheet(n); }); },
      getUrl: function () { return '#mock-spreadsheet'; },
      toast: function () {}
    };

    // ---------- Cache ----------
    var cache = {
      get: function (k) {
        var e = cacheMap[k];
        if (!e || e.exp < Date.now()) return null;
        return e.v;
      },
      getAll: function (keys) {
        var o = {};
        keys.forEach(function (k) { var v = cache.get(k); if (v !== null) o[k] = v; });
        return o;
      },
      put: function (k, v, ttl) { cacheMap[k] = { v: String(v), exp: Date.now() + (ttl || 600) * 1000 }; },
      putAll: function (m, ttl) { Object.keys(m).forEach(function (k) { cache.put(k, m[k], ttl); }); },
      remove: function (k) { delete cacheMap[k]; },
      removeAll: function (ks) { ks.forEach(function (k) { delete cacheMap[k]; }); }
    };

    function bytesHash(s) {
      // แฮชแบบง่าย 16 ไบต์ (ใช้ทำคีย์แคชเท่านั้น)
      var out = [], h = 2166136261;
      for (var round = 0; round < 16; round++) {
        for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + round; h = Math.imul(h, 16777619); }
        out.push(((h >>> 0) % 256) - 128);
      }
      return out;
    }

    return {
      SpreadsheetApp: {
        getActiveSpreadsheet: function () { return spreadsheet; },
        openById: function () { return spreadsheet; },
        flush: function () {},
        getUi: function () { throw new Error('no ui'); }
      },
      CacheService: { getScriptCache: function () { return cache; } },
      LockService: {
        getScriptLock: function () {
          return { tryLock: function () { return true; }, waitLock: function () {}, releaseLock: function () {} };
        }
      },
      PropertiesService: {
        getScriptProperties: function () {
          return {
            getProperty: function (k) { return props.hasOwnProperty(k) ? props[k] : null; },
            setProperty: function (k, v) { props[k] = String(v); save(); }
          };
        }
      },
      Utilities: {
        DigestAlgorithm: { MD5: 'MD5' },
        Charset: { UTF_8: 'UTF_8' },
        computeDigest: function (alg, s) { return bytesHash(String(s)); },
        getUuid: function () { return 'xxxxxxxx-xxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); },
        sleep: function () {}
      },
      ContentService: {
        MimeType: { JSON: 'json' },
        createTextOutput: function (s) { return { setMimeType: function () { return this; }, getContent: function () { return s; } }; }
      },
      UrlFetchApp: { fetch: function () { throw new Error('UrlFetchApp ใช้ไม่ได้ในโหมดทดลอง'); } },
      ScriptApp: { getProjectTriggers: function () { return []; }, deleteTrigger: function () {}, newTrigger: function () { throw new Error('mock'); } },
      Session: { getScriptTimeZone: function () { return 'Asia/Bangkok'; } },
      _store: store,
      _props: props,
      _hasData: function () { return store.order.length > 0; },
      _reload: reload
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = createGasEnv;
  else root.createGasEnv = createGasEnv;
})(this);
