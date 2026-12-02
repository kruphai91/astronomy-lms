/**
 * icons.js — ชุดไอคอนแบบทึบหลายสี (SVG sprite)
 * ใส่ sprite ไว้ในหน้าเว็บครั้งเดียว แล้วเรียกใช้ด้วย <svg class="icon"><use href="#i-ชื่อ"/></svg>
 * หรือผ่าน UI.icon('ชื่อ') ใน ui.js
 * ชื่อที่มี: home checkin book tracker trophy telescope planet rocket clock done alert
 *           constellation moon cloud lock send student chat star
 */
(function () {
  'use strict';
  var SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>\n' +
    ' <linearGradient id="gRoof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A5B"/><stop offset="1" stop-color="#E0365F"/></linearGradient>\n' +
    ' <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4D6"/><stop offset="1" stop-color="#F6C871"/></linearGradient>\n' +
    ' <linearGradient id="gCyan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67E8F9"/><stop offset="1" stop-color="#3B82F6"/></linearGradient>\n' +
    ' <linearGradient id="gMag" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F472B6"/><stop offset="1" stop-color="#A855F7"/></linearGradient>\n' +
    ' <linearGradient id="gPurp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C084FC"/><stop offset="1" stop-color="#EC4899"/></linearGradient>\n' +
    ' <linearGradient id="gTeal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5EEAD4"/><stop offset="1" stop-color="#10B981"/></linearGradient>\n' +
    ' <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FEF08A"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>\n' +
    ' <linearGradient id="gGoldD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F59E0B"/><stop offset="1" stop-color="#B45309"/></linearGradient>\n' +
    ' <linearGradient id="gIndigo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#60A5FA"/><stop offset="1" stop-color="#6366F1"/></linearGradient>\n' +
    ' <linearGradient id="gSilver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F8FAFC"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>\n' +
    ' <linearGradient id="gRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FB7185"/><stop offset="1" stop-color="#DC2626"/></linearGradient>\n' +
    ' <linearGradient id="gFlame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE047"/><stop offset=".5" stop-color="#FB923C"/><stop offset="1" stop-color="#EF4444" stop-opacity=".2"/></linearGradient>\n' +
    ' <linearGradient id="gGreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#86EFAC"/><stop offset="1" stop-color="#16A34A"/></linearGradient>\n' +
    ' <linearGradient id="gPink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FDA4AF"/><stop offset="1" stop-color="#E11D48"/></linearGradient>\n' +
    ' <linearGradient id="gAmber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE68A"/><stop offset="1" stop-color="#F97316"/></linearGradient>\n' +
    ' <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0F9FF"/><stop offset="1" stop-color="#7DD3FC"/></linearGradient>\n' +
    ' <linearGradient id="gNavy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#312E81"/></linearGradient>\n' +
    ' <radialGradient id="gPlanet" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FDE68A"/><stop offset=".45" stop-color="#FB923C"/><stop offset="1" stop-color="#BE185D"/></radialGradient>\n' +
    ' <radialGradient id="gMoon" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFBEB"/><stop offset="1" stop-color="#FCD34D"/></radialGradient>\n' +
    '</defs>\n' +
    ' <symbol id="i-home" viewBox="0 0 32 32">\n' +
    '  <path d="M6 14.5h20V27a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" fill="url(#gWall)"/>\n' +
    '  <path d="M16 3 2.6 14.3a1.5 1.5 0 0 0 1.9 2.3L16 7l11.5 9.6a1.5 1.5 0 0 0 1.9-2.3Z" fill="url(#gRoof)"/>\n' +
    '  <path d="M13 29v-6.5a3 3 0 0 1 6 0V29Z" fill="#7C3AED"/>\n' +
    '  <rect x="20" y="16.5" width="4" height="4" rx="1" fill="#38BDF8"/><rect x="8" y="16.5" width="4" height="4" rx="1" fill="#38BDF8"/>\n' +
    '  <path d="m24 3.5.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2Z" fill="#FDE047"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-checkin" viewBox="0 0 32 32">\n' +
    '  <rect x="3" y="5" width="26" height="22" rx="5" fill="url(#gCyan)"/>\n' +
    '  <path d="M3 10a5 5 0 0 1 5-5h16a5 5 0 0 1 5 5v1H3Z" fill="url(#gMag)"/>\n' +
    '  <circle cx="8" cy="8" r="1.1" fill="#fff"/><circle cx="11.5" cy="8" r="1.1" fill="#fff" opacity=".7"/>\n' +
    '  <circle cx="16" cy="19" r="6.2" fill="#22C55E"/>\n' +
    '  <path d="m12.9 19.1 2.2 2.2 4.1-4.3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-book" viewBox="0 0 32 32">\n' +
    '  <path d="M5 6.5A3.5 3.5 0 0 1 8.5 3H25a2 2 0 0 1 2 2v19H8.5A3.5 3.5 0 0 0 5 27.5Z" fill="url(#gPurp)"/>\n' +
    '  <path d="M5 27.5A3.5 3.5 0 0 1 8.5 24H27v5H8.5A3.5 3.5 0 0 1 5 27.5Z" fill="#F5F3FF"/>\n' +
    '  <path d="M9 25.6h15" stroke="#C4B5FD" stroke-width="1"/>\n' +
    '  <circle cx="17.5" cy="12.5" r="5.5" fill="#1E1B4B" opacity=".35"/>\n' +
    '  <path d="m17.5 8 1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.7 1.4.5-3-2.2-2.1 3-.4Z" fill="url(#gGold)"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-tracker" viewBox="0 0 32 32">\n' +
    '  <rect x="5" y="4" width="22" height="25" rx="4" fill="url(#gTeal)"/>\n' +
    '  <rect x="7.5" y="7.5" width="17" height="19" rx="2.5" fill="#ECFDF5"/>\n' +
    '  <rect x="11" y="2" width="10" height="5" rx="2.2" fill="url(#gAmber)"/>\n' +
    '  <circle cx="11" cy="12.5" r="1.9" fill="#22C55E"/><rect x="14.5" y="11.5" width="7.5" height="2" rx="1" fill="#99F6E4"/>\n' +
    '  <circle cx="11" cy="17.5" r="1.9" fill="#FBBF24"/><rect x="14.5" y="16.5" width="7.5" height="2" rx="1" fill="#99F6E4"/>\n' +
    '  <circle cx="11" cy="22.5" r="1.9" fill="#F43F5E"/><rect x="14.5" y="21.5" width="5" height="2" rx="1" fill="#99F6E4"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-trophy" viewBox="0 0 32 32">\n' +
    '  <path d="M9 6H4.5v2.5A5.5 5.5 0 0 0 10 14l.6-2.3A3 3 0 0 1 7.5 8.7V8.5H9Zm14 0h4.5v2.5A5.5 5.5 0 0 1 22 14l-.6-2.3a3 3 0 0 0 3.1-3V8.5H23Z" fill="url(#gGoldD)"/>\n' +
    '  <path d="M9 4h14v7a7 7 0 0 1-14 0Z" fill="url(#gGold)"/>\n' +
    '  <path d="M14 17.5h4l.8 5h-5.6Z" fill="url(#gGoldD)"/>\n' +
    '  <rect x="9.5" y="22.5" width="13" height="6" rx="2" fill="url(#gNavy)"/>\n' +
    '  <rect x="12.5" y="24.6" width="7" height="1.8" rx=".9" fill="#FDE047"/>\n' +
    '  <path d="m16 6.3 1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3Z" fill="url(#gRed)"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-telescope" viewBox="0 0 32 32">\n' +
    '  <path d="M14.6 17.2 9.4 29.3m5.2-12.1 4.9 12.1" stroke="url(#gSilver)" stroke-width="2.4" stroke-linecap="round"/>\n' +
    '  <path d="m3.4 15.2 17.8-8.9 3 6-17.8 8.9Z" fill="url(#gIndigo)"/>\n' +
    '  <path d="m20 5.3 5.2-2.6a1.5 1.5 0 0 1 2 .7l2.8 5.6a1.5 1.5 0 0 1-.7 2l-5.2 2.6Z" fill="url(#gMag)"/>\n' +
    '  <path d="m1.6 15.9 2.6-1.3 3 6-2.6 1.3a1 1 0 0 1-1.3-.4l-2.2-4.3a1 1 0 0 1 .5-1.3Z" fill="url(#gAmber)"/>\n' +
    '  <circle cx="14.6" cy="16.6" r="2.4" fill="url(#gGold)"/>\n' +
    '  <path d="m27 18 .6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.3.7.3-1.4-1-1 1.4-.2Z" fill="#FDE047"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-planet" viewBox="0 0 32 32">\n' +
    '  <path d="M3 21.2c-1.4 2.3-1.6 4-.6 4.7 1.9 1.3 8.4-1.4 14.6-6s10.6-9.8 9.6-11.9c-.4-.9-1.8-1.1-3.8-.6" fill="none" stroke="#0E7490" stroke-width="3" stroke-linecap="round"/>\n' +
    '  <circle cx="16" cy="16" r="9" fill="url(#gPlanet)"/>\n' +
    '  <path d="M9 13.5c2-1 4.5-1 6.5 0M10.5 20c2.5.4 5-.2 7-1.4" stroke="#FDE68A" stroke-width="1.2" stroke-linecap="round" opacity=".6" fill="none"/>\n' +
    '  <path d="M7.4 18.8c3.2.6 8.4-1.4 12.9-4.9 2.5-2 4.3-4 5.1-5.6" fill="none" stroke="#67E8F9" stroke-width="2.6" stroke-linecap="round"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-rocket" viewBox="0 0 32 32">\n' +
    '  <path d="M13 22h6c-.4 3.6-1.6 6.2-3 8-1.4-1.8-2.6-4.4-3-8Z" fill="url(#gFlame)"/>\n' +
    '  <path d="M10.4 15.6 5.6 19l1.1 5 4.8-3Zm11.2 0 4.8 3.4-1.1 5-4.8-3Z" fill="url(#gRed)"/>\n' +
    '  <path d="M16 2c5 3 7.2 8.6 6.3 15.2L19.4 21h-6.8l-2.9-3.8C8.8 10.6 11 5 16 2Z" fill="url(#gSilver)"/>\n' +
    '  <path d="M16 2c2.4 1.4 4.1 3.5 5.1 6h-10.2c1-2.5 2.7-4.6 5.1-6Z" fill="url(#gRed)"/>\n' +
    '  <circle cx="16" cy="12.5" r="3" fill="#1E3A8A"/><circle cx="16" cy="12.5" r="2" fill="#38BDF8"/><circle cx="15.3" cy="11.8" r=".7" fill="#fff"/>\n' +
    '  <rect x="14.8" y="16.5" width="2.4" height="4.5" rx="1.2" fill="#94A3B8"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-clock" viewBox="0 0 32 32">\n' +
    '  <rect x="13" y="2.5" width="6" height="3" rx="1.5" fill="url(#gAmber)"/>\n' +
    '  <circle cx="16" cy="17" r="12" fill="url(#gPink)"/>\n' +
    '  <circle cx="16" cy="17" r="8.8" fill="#FFF1F2"/>\n' +
    '  <path d="M16 11.5V17l3.6 2.4" fill="none" stroke="#1E1B4B" stroke-width="2.4" stroke-linecap="round"/>\n' +
    '  <circle cx="16" cy="17" r="1.4" fill="#E11D48"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-done" viewBox="0 0 32 32">\n' +
    '  <path d="M16 2.5 19.6 5l4.4-.2 1.3 4.2 3.6 2.6-1.5 4.2 1.5 4.2-3.6 2.6-1.3 4.2-4.4-.2L16 29.5 12.4 27l-4.4.2-1.3-4.2-3.6-2.6L4.6 16l-1.5-4.2L6.7 9.2 8 5l4.4.2Z" fill="url(#gGreen)"/>\n' +
    '  <circle cx="16" cy="16" r="8.5" fill="#15803D" opacity=".35"/>\n' +
    '  <path d="m10.8 16.2 3.6 3.6 7-7.4" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-alert" viewBox="0 0 32 32">\n' +
    '  <path d="M13.4 4.6a3 3 0 0 1 5.2 0l10.9 19.2A3 3 0 0 1 26.9 28H5.1a3 3 0 0 1-2.6-4.2Z" fill="url(#gAmber)"/>\n' +
    '  <rect x="14.6" y="11" width="2.8" height="8.5" rx="1.4" fill="#7C2D12"/><circle cx="16" cy="23" r="1.7" fill="#7C2D12"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-constellation" viewBox="0 0 32 32">\n' +
    '  <path d="M6 8 14 12l9-6M14 12l4 10 8 2M18 22l-10 4" fill="none" stroke="#A5B4FC" stroke-width="1.4"/>\n' +
    '  <circle cx="6" cy="8" r="2.6" fill="#38BDF8"/><circle cx="14" cy="12" r="2.2" fill="#F472B6"/>\n' +
    '  <circle cx="23" cy="6" r="3" fill="url(#gGold)"/><circle cx="18" cy="22" r="2.4" fill="#A78BFA"/>\n' +
    '  <circle cx="26" cy="24" r="2" fill="#34D399"/><circle cx="8" cy="26" r="2.6" fill="#FB923C"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-moon" viewBox="0 0 32 32">\n' +
    '  <path d="M26.5 20.5A12 12 0 0 1 11.5 5.5a12 12 0 1 0 15 15Z" fill="url(#gMoon)"/>\n' +
    '  <circle cx="13" cy="20" r="2.2" fill="#F59E0B" opacity=".45"/><circle cx="18.5" cy="24" r="1.4" fill="#F59E0B" opacity=".45"/><circle cx="9" cy="14" r="1.3" fill="#F59E0B" opacity=".45"/>\n' +
    '  <path d="m24 4 .6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.3.7.3-1.4-1-1 1.4-.2Z" fill="#A78BFA"/><circle cx="28" cy="11" r="1.1" fill="#38BDF8"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-cloud" viewBox="0 0 32 32">\n' +
    '  <path d="M9 26a7 7 0 0 1-1.2-13.9A9 9 0 0 1 25 11.5 6.8 6.8 0 0 1 24 26Z" fill="url(#gSky)"/>\n' +
    '  <circle cx="16" cy="19" r="5.5" fill="url(#gIndigo)"/>\n' +
    '  <path d="M16 22v-6m-2.6 2.5L16 15.9l2.6 2.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-lock" viewBox="0 0 32 32">\n' +
    '  <path d="M10 14v-3.5a6 6 0 0 1 12 0V14" fill="none" stroke="url(#gMag)" stroke-width="3.2"/>\n' +
    '  <rect x="5.5" y="13" width="21" height="16" rx="4" fill="url(#gGold)"/>\n' +
    '  <circle cx="16" cy="20" r="2.4" fill="#7C3AED"/><rect x="15" y="21" width="2" height="4.5" rx="1" fill="#7C3AED"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-send" viewBox="0 0 32 32">\n' +
    '  <path d="M28.6 3.4 3.8 13.2c-1.3.5-1.2 2.4.2 2.8l9 2.8 2.8 9c.4 1.4 2.3 1.5 2.8.2Z" fill="url(#gCyan)"/>\n' +
    '  <path d="M28.6 3.4 13 18.8l2.8 9c.4 1.4 2.3 1.5 2.8.2Z" fill="url(#gNavy)"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-student" viewBox="0 0 32 32">\n' +
    '  <path d="M8 14v6c0 2.6 3.6 4.7 8 4.7s8-2.1 8-4.7v-6l-8 3.7Z" fill="url(#gIndigo)"/>\n' +
    '  <path d="M16 4 2 10.5 16 17l14-6.5Z" fill="url(#gNavy)"/>\n' +
    '  <path d="M27 11.5v8" stroke="#FBBF24" stroke-width="1.8" stroke-linecap="round"/><circle cx="27" cy="21" r="2" fill="url(#gGold)"/>\n' +
    ' </symbol>\n' +
    ' <symbol id="i-chat" viewBox="0 0 32 32">\n' +
    '  <path d="M16 4C8.3 4 2.5 8.9 2.5 15c0 5.4 4.6 9.9 10.9 10.8l-.6 3.4c-.1.7.6 1.2 1.2.8l5.1-3.6C25.7 25.4 29.5 20.6 29.5 15 29.5 8.9 23.7 4 16 4Z" fill="url(#gGreen)"/>\n' +
    '  <circle cx="10.5" cy="15" r="1.9" fill="#fff"/><circle cx="16" cy="15" r="1.9" fill="#fff"/><circle cx="21.5" cy="15" r="1.9" fill="#fff"/>\n' +
    ' </symbol>\n' +
    '\n' +
    ' <symbol id="i-star" viewBox="0 0 32 32">\n' +
    '  <path d="m16 2.5 4 8.4 9.2 1.2-6.7 6.4 1.7 9.1L16 23.2l-8.2 4.4 1.7-9.1-6.7-6.4 9.2-1.2Z" fill="url(#gGold)"/>\n' +
    '  <path d="m16 2.5 4 8.4 9.2 1.2-6.7 6.4 1.7 9.1L16 23.2Z" fill="url(#gGoldD)" opacity=".55"/>\n' +
    '  <circle cx="13" cy="12" r="1.6" fill="#fff" opacity=".8"/>\n' +
    ' </symbol>\n' +
    '</svg>';
  function inject() {
    if (document.getElementById('astro-icon-sprite')) return;
    var d = document.createElement('div');
    d.id = 'astro-icon-sprite';
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = SPRITE;
    document.body.insertBefore(d, document.body.firstChild);
  }
  if (document.body) inject(); else document.addEventListener('DOMContentLoaded', inject);
})();
