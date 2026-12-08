/**
 * ui.js — ไอคอนอวกาศ + ตัวช่วยแสดงผล (toast, modal, วันที่ภาษาไทย)
 */
(function () {
  'use strict';
  var P = {
    telescope: '<path d="M4 15l13-6.5M6.5 19l3-6.4M13 19l-3-6.4M3.2 12.6l2.6 5.2 3.1-1.6-2.6-5.2zM9 9.7l1.9 3.8 8.8-4.4-1.9-3.8z"/><circle cx="10" cy="12.6" r="1"/>',
    planet: '<circle cx="12" cy="12" r="5.5"/><path d="M4.8 15.6C2.4 17.4 1.5 19 2.2 19.9c1.2 1.6 6.7-.6 12.2-4.9s8.6-9.3 7.4-10.9c-.6-.9-2.4-.5-4.9.9"/>',
    rocket: '<path d="M12 2.5c3.5 2 5 5.8 4.6 10.3L14 15.5h-4l-2.6-2.7C7 8.3 8.5 4.5 12 2.5z"/><circle cx="12" cy="9" r="1.7"/><path d="M8 13l-3 2.2.8 3.3L9 16.4M16 13l3 2.2-.8 3.3L15 16.4M10.3 18.3c.3 1.5 1 2.5 1.7 3.2.7-.7 1.4-1.7 1.7-3.2"/>',
    constellation: '<circle cx="5" cy="6" r="1.4"/><circle cx="11" cy="9" r="1.4"/><circle cx="18" cy="5" r="1.4"/><circle cx="16" cy="15" r="1.4"/><circle cx="7" cy="18" r="1.4"/><path d="M6.3 6.7l3.4 1.6M12.4 8.4l4.3-2.6M11.6 10.3l3.6 3.4M14.8 15.7l-6.4 1.8"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M12 8.5l1.2 2.3 2.3 1.2-2.3 1.2L12 15.5l-1.2-2.3L8.5 12l2.3-1.2z"/>',
    checkin: '<path d="M4 7V5a1 1 0 011-1h2M17 4h2a1 1 0 011 1v2M20 17v2a1 1 0 01-1 1h-2M7 20H5a1 1 0 01-1-1v-2"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 006.5 23H20M8 7h8M8 11h6"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 21h7M9.5 17h5v4h-5z"/>',
    home: '<path d="M3 11l9-7 9 7M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    send: '<path d="M21 3L10.5 13.5M21 3l-6.5 18-4-7.5-7.5-4z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4 3.8-6.3 7.5-6.3s6.7 2.3 7.5 6.3"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 5v6h-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
    comet: '<circle cx="16.5" cy="7.5" r="3"/><path d="M14.3 9.7L4 20M13 8L6 11M16 10.8l-3 7"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>'
  };

  // ไอคอนแบบทึบหลายสี (จาก icons.js) — ชื่อเดิมในระบบ → ชื่อไอคอนใหม่
  // ไอคอนปุ่มเล็ก ๆ (เมนู, ลูกศร, ปิด, รีเฟรช ฯลฯ) ยังใช้แบบเส้นเพื่อให้ดูสะอาด
  var SOLID = {
    home: 'home', checkin: 'checkin', book: 'book', list: 'tracker', trophy: 'trophy', telescope: 'telescope',
    planet: 'planet', rocket: 'rocket', comet: 'rocket', clock: 'clock', check: 'done', alert: 'alert',
    constellation: 'constellation', moon: 'moon', save: 'cloud', lock: 'lock', send: 'send',
    user: 'student', users: 'student', star: 'star', sparkle: 'star'
  };

  function icon(name, cls) {
    if (SOLID[name] && document.getElementById('astro-icon-sprite')) {
      return '<svg class="icon icon-solid ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + SOLID[name] + '"/></svg>';
    }
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.star) + '</svg>';
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var TZ = 'Asia/Bangkok';
  function fmtDate(iso, withTime) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d)) return '-';
    var o = { timeZone: TZ, day: 'numeric', month: 'short', year: '2-digit' };
    if (withTime !== false) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleString('th-TH', o) + (withTime !== false ? ' น.' : '');
  }
  function fmtTime(iso) {
    if (!iso) return '-';
    return new Date(iso).toLocaleTimeString('th-TH', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }) + ' น.';
  }
  function relDue(iso) {
    if (!iso) return 'ไม่มีกำหนดส่ง';
    var diff = new Date(iso) - Date.now();
    var abs = Math.abs(diff), mins = Math.round(abs / 60000), hrs = Math.round(abs / 3600000), days = Math.round(abs / 86400000);
    var t = mins < 60 ? mins + ' นาที' : hrs < 36 ? hrs + ' ชั่วโมง' : days + ' วัน';
    return diff >= 0 ? 'เหลือเวลาอีก ' + t : 'เลยกำหนดมา ' + t;
  }

  var STATE_TEXT = { done: 'ส่งแล้ว', late: 'ส่งช้า', todo: 'ยังไม่ส่ง', overdue: 'เลยกำหนด' };
  function stateChip(state, extra) {
    return '<span class="chip ' + state + '">' + STATE_TEXT[state] + '</span>' + (extra || '');
  }

  function toast(msg, type) {
    var wrap = document.querySelector('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
    var t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 2800);
    setTimeout(function () { t.remove(); }, 3200);
  }

  /** modal({title, html, actions:[{label, cls, value}]}) → Promise(value) */
  function modal(opt) {
    return new Promise(function (resolve) {
      var back = document.createElement('div');
      back.className = 'modal-back';
      var acts = (opt.actions || [{ label: 'ตกลง', cls: 'btn-primary', value: true }]).map(function (a, i) {
        return '<button class="btn ' + (a.cls || '') + '" data-i="' + i + '">' + a.label + '</button>';
      }).join('');
      back.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' +
        (opt.title ? '<h2>' + opt.title + '</h2>' : '') + '<div>' + (opt.html || '') + '</div>' +
        '<div class="modal-actions">' + acts + '</div></div>';
      document.body.appendChild(back);
      function close(v) { back.remove(); resolve(v); }
      back.addEventListener('click', function (e) {
        var b = e.target.closest('[data-i]');
        if (b) return close(opt.actions ? opt.actions[+b.dataset.i].value : true);
        if (e.target === back && opt.dismissable !== false) close(null);
      });
      var first = back.querySelector('.btn-primary, .btn-gold') || back.querySelector('.btn');
      if (first) first.focus();
    });
  }

  function confirmBox(title, html, okLabel, okCls) {
    return modal({
      title: title, html: html,
      actions: [{ label: 'ยกเลิก', cls: 'btn-ghost', value: false }, { label: okLabel || 'ยืนยัน', cls: okCls || 'btn-primary', value: true }]
    });
  }

  /** ทรงกลมฟ้า (Armillary sphere) แบบหมุน — ใช้ในการ์ดต้อนรับหน้าหลัก */
  function armillary(cls) {
    return '<svg class="armillary ' + (cls || '') + '" viewBox="0 0 300 300" aria-hidden="true">' +
      '<defs><radialGradient id="armCore" cx=".5" cy=".5" r=".5">' +
      '<stop offset="0" stop-color="#FDE68A" stop-opacity=".6"/><stop offset=".35" stop-color="#818CF8" stop-opacity=".2"/>' +
      '<stop offset="1" stop-color="#38BDF8" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="150" cy="150" r="125" fill="url(#armCore)"/>' +
      // วงนอกประ หมุนทวน
      '<g class="arm-spin-rev"><circle cx="150" cy="150" r="140" fill="none" stroke="#38BDF8" stroke-opacity=".3" stroke-dasharray="2 7"/>' +
      '<circle cx="150" cy="10" r="3" fill="#A5B4FC"/></g>' +
      '<circle cx="150" cy="150" r="122" fill="none" stroke="#818CF8" stroke-opacity=".5"/>' +
      // วงแหวนหมุน: สุริยวิถีเอียง 23.5° + เส้นเมริเดียน + ดาวเคราะห์โคจร
      '<g class="arm-spin">' +
      '<ellipse cx="150" cy="150" rx="122" ry="40" fill="none" stroke="#38BDF8" stroke-opacity=".6" transform="rotate(-23.5 150 150)"/>' +
      '<ellipse cx="150" cy="150" rx="40" ry="122" fill="none" stroke="#818CF8" stroke-opacity=".45"/>' +
      '<ellipse cx="150" cy="150" rx="86" ry="122" fill="none" stroke="#818CF8" stroke-opacity=".28"/>' +
      '<circle cx="262" cy="104" r="11" fill="#38BDF8" opacity=".22"/><circle cx="262" cy="104" r="5" fill="#7DD3FC"/>' +
      '<circle cx="45" cy="196" r="3.5" fill="#F472B6"/></g>' +
      // เส้นศูนย์สูตรฟ้า
      '<ellipse cx="150" cy="150" rx="122" ry="22" fill="none" stroke="#FBBF24" stroke-opacity=".35" stroke-dasharray="3 5"/>' +
      // กลุ่มดาวเล็ก ๆ บนทรงกลม
      '<path d="M62 60 104 88 148 64 196 92 234 52" fill="none" stroke="#A5B4FC" stroke-opacity=".55"/>' +
      '<g fill="#E0F2FE"><circle cx="62" cy="60" r="2.6"/><circle cx="104" cy="88" r="2"/><circle cx="148" cy="64" r="2.4"/>' +
      '<circle cx="196" cy="92" r="1.8"/><circle cx="234" cy="52" r="3"/></g>' +
      // ดวงอาทิตย์ตรงกลาง (เต้นช้า ๆ)
      '<circle class="arm-pulse" cx="150" cy="150" r="14" fill="#FBBF24" opacity=".25"/>' +
      '<circle cx="150" cy="150" r="6.5" fill="#FEF3C7"/></svg>';
  }

  function loadingHTML(text) {
    return '<div class="splash"><div><div class="orbit"><i></i></div><p class="muted">' + esc(text || 'กำลังเชื่อมต่อสถานีอวกาศ...') + '</p></div></div>';
  }

  /**
   * แปลงลิงก์ไฟล์เอกสาร → ลิงก์สำหรับฝัง/เปิด/ดาวน์โหลด/ภาพย่อ
   * รองรับ Google Drive, Google Slides/Docs, OneDrive/SharePoint (ลิงก์ฝัง), YouTube และไฟล์ตรง (.pdf .mp4)
   */
  function media(url) {
    var u = String(url || '').trim(), m, id;
    var o = { url: u, embed: u, open: u, download: null, thumb: null, video: null, src: 'web', embeddable: true };
    if ((m = u.match(/docs\.google\.com\/presentation\/d\/e\/([\w-]+)/))) {
      o.src = 'gslides';
      o.embed = 'https://docs.google.com/presentation/d/e/' + m[1] + '/embed?start=false&loop=false&delayms=60000';
      o.open = 'https://docs.google.com/presentation/d/e/' + m[1] + '/pub?start=false&loop=false';
    } else if ((m = u.match(/docs\.google\.com\/presentation\/d\/([\w-]{10,})/))) {
      id = m[1]; o.src = 'gslides';
      o.embed = 'https://docs.google.com/presentation/d/' + id + '/embed?start=false&loop=false&delayms=60000';
      o.open = 'https://docs.google.com/presentation/d/' + id + '/present';
      o.download = 'https://docs.google.com/presentation/d/' + id + '/export/pdf';
      o.thumb = 'https://drive.google.com/thumbnail?id=' + id + '&sz=w800';
    } else if ((m = u.match(/docs\.google\.com\/document\/d\/([\w-]{10,})/))) {
      id = m[1]; o.src = 'gdocs';
      o.embed = 'https://docs.google.com/document/d/' + id + '/preview';
      o.open = 'https://docs.google.com/document/d/' + id + '/view';
      o.download = 'https://docs.google.com/document/d/' + id + '/export?format=pdf';
      o.thumb = 'https://drive.google.com/thumbnail?id=' + id + '&sz=w800';
    } else if ((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/))) {
      id = m[1]; o.src = 'drive';
      o.embed = 'https://drive.google.com/file/d/' + id + '/preview';
      o.open = 'https://drive.google.com/file/d/' + id + '/view';
      o.download = 'https://drive.google.com/uc?export=download&id=' + id;
      o.thumb = 'https://drive.google.com/thumbnail?id=' + id + '&sz=w800';
    } else if (/youtube\.com\/playlist/.test(u) && (m = u.match(/[?&]list=([\w-]+)/))) {
      o.src = 'youtube'; o.playlist = true;
      o.embed = 'https://www.youtube-nocookie.com/embed/videoseries?list=' + m[1] + '&rel=0';
      o.open = 'https://www.youtube.com/playlist?list=' + m[1];
    } else if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/))) {
      o.src = 'youtube';
      var lst = u.match(/[?&]list=([\w-]+)/);
      o.embed = 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0' + (lst ? '&list=' + lst[1] : '');
      var st = u.match(/[?&]t=(\d+)/);
      if (st) o.embed += '&start=' + st[1];
      o.open = 'https://www.youtube.com/watch?v=' + m[1];
      o.thumb = 'https://img.youtube.com/vi/' + m[1] + '/hqdefault.jpg';
    } else if (/onedrive\.live\.com|sharepoint\.com|1drv\.ms|officeapps\.live\.com/.test(u)) {
      o.src = 'office';
      if (/onedrive\.live\.com\/redir/.test(u)) o.embed = u.replace('/redir', '/embed');
      // ลิงก์แชร์ SharePoint ของโรงเรียน (Microsoft 365) → ขอแบบฝัง
      else if (/sharepoint\.com\/:p:\//.test(u) && !/action=embedview/.test(u)) o.embed = u + (u.indexOf('?') >= 0 ? '&' : '?') + 'action=embedview';
      // ลิงก์แชร์ธรรมดา (ไม่ใช่ลิงก์ฝัง) เปิดในหน้าเว็บนี้ไม่ได้ → ให้ครูใช้ "ฝัง (Embed)"
      o.embeddable = /\/embed|action=embedview|embed=|wopiframe|officeapps/i.test(o.embed);
    } else if (/\.(mp4|webm)(\?|$)/i.test(u)) {
      o.src = 'file'; o.video = u; o.download = u;
    } else if (/\.pdf(\?|$)/i.test(u)) {
      o.src = 'file'; o.download = u;
    }
    return o;
  }

  /**
   * อ่านช่อง "วิดีโออธิบายใบงาน" (หลายคลิป): บรรทัดลิงก์ = คลิปใหม่ ("ลิงก์ | ชื่อคลิป")
   * บรรทัดเวลา เช่น "2:30 ข้อ 1–3" = จุดอธิบายของคลิปก่อนหน้า
   */
  function parseVideos(text) {
    var clips = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var u = line.match(/https?:\/\/\S+/);
      if (u) {
        var rest = line.replace(u[0], '').replace(/^[\s|:\-–]+/, '').trim();
        clips.push({ url: u[0], title: rest, marks: [], media: media(u[0]) });
        return;
      }
      var t = line.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*[-–:.]?\s*(.*)$/);
      if (t && clips.length) {
        var sec = (+(t[1] || 0)) * 3600 + (+t[2]) * 60 + (+t[3]);
        clips[clips.length - 1].marks.push({ t: sec, label: t[4] || line.split(/\s+/)[0] });
      }
    });
    clips.forEach(function (c, i) { if (!c.title) c.title = clips.length > 1 ? 'คลิปที่ ' + (i + 1) : 'วิดีโออธิบาย'; });
    return clips;
  }

  /** เวลาเป็น m:ss */
  function fmtSec(s) { var m = Math.floor(s / 60), x = s % 60; return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }

  /** URL คลิปที่เริ่มที่วินาทีที่กำหนด */
  function seekUrl(embed, sec, autoplay) {
    var e = embed.replace(/([?&])(start|autoplay)=\d+/g, '$1').replace(/[?&]+$/, '').replace('?&', '?');
    var j = e.indexOf('?') >= 0 ? '&' : '?';
    return e + (sec ? j + 'start=' + sec : '') + (autoplay ? (sec ? '&' : j) + 'autoplay=1' : '');
  }

  window.UI = {
    media: media, parseVideos: parseVideos, fmtSec: fmtSec, seekUrl: seekUrl,
    icon: icon, esc: esc, fmtDate: fmtDate, fmtTime: fmtTime, relDue: relDue,
    stateChip: stateChip, STATE_TEXT: STATE_TEXT, toast: toast, modal: modal, confirm: confirmBox, loadingHTML: loadingHTML,
    armillary: armillary
  };
})();
