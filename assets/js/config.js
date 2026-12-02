/**
 * ตั้งค่าระบบ — แก้ไขไฟล์นี้ไฟล์เดียวหลังติดตั้ง Backend และ LIFF เสร็จ
 */
window.LMS_CONFIG = {
  // URL ของ Apps Script Web App (ลงท้ายด้วย /exec)
  API_URL: 'https://script.google.com/macros/s/PASTE_DEPLOYMENT_ID_HERE/exec',

  // LIFF ID จาก LINE Developers Console (รูปแบบ 1234567890-AbCdEfGh)
  LIFF_ID: 'PASTE_LIFF_ID_HERE',

  // โหมดทดลอง: true = ใช้ฐานข้อมูลจำลองในเบราว์เซอร์ (ไม่ต่อ LINE/Google)
  // 'auto' = เปิดเองเมื่อยังไม่ได้ใส่ API_URL หรือเมื่อเปิดด้วย ?mock=1
  MOCK: 'auto',

  // อนุญาตทดสอบด้วย ?dev=<LINE_User_ID> (ต้องตั้ง DEV_MODE=true ฝั่ง Apps Script ด้วย)
  // *** ปิดเป็น false ก่อนเปิดใช้งานจริง ***
  ALLOW_DEV: false,

  SCHOOL: 'โรงเรียนชลกันยานุกูล',
  COURSE: 'โลก ดาราศาสตร์ และอวกาศ',
  TEACHER: 'ครูไผ่',
  TERM: 'ภาคเรียนที่ 2/2569',

  // เปลี่ยนเลขนี้ทุกครั้งที่แก้ไฟล์ใบงาน เพื่อบังคับให้มือถือโหลดไฟล์ใหม่ (กันแคช)
  VERSION: '1.0.0'
};

(function () {
  var c = window.LMS_CONFIG;
  var q = new URLSearchParams(location.search);
  if (c.MOCK === 'auto') c.MOCK = q.get('mock') === '1' || /PASTE_/.test(c.API_URL);
  if (q.get('mock') === '0') c.MOCK = false;
})();
