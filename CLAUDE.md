# Astro LMS — บริบทโปรเจกต์สำหรับ Claude

ระบบจัดการเรียนรู้วิชาโลก ดาราศาสตร์ และอวกาศ ม.6/1–9 โรงเรียนชลกันยานุกูล (ครูไผ่)
นักเรียนเข้าผ่าน LINE OA Rich Menu (LIFF) · ข้อมูลอยู่ใน Google Sheets ผ่าน Apps Script Web App
ตอบผู้ใช้เป็นภาษาไทย ผู้ใช้ไม่ใช่โปรแกรมเมอร์ อธิบายขั้นตอนเป็นภาษาง่าย ๆ

## โครงสร้าง
- repo นี้ = หน้าเว็บ (GitHub Pages, โดเมน `lms.kruphai91.in.th` ผ่านไฟล์ `CNAME` — ห้ามลบ)
  - `index.html` นักเรียน (เช็คอิน / ใบงาน / ติดตามงาน / ผลการเรียน) · `admin.html` หลังบ้านครู
  - `assets/js/config.js` มี API_URL และ LIFF_ID จริง — ห้ามเขียนทับด้วยค่าตัวอย่าง
  - `assets/js/app.js` (นักเรียน), `admin.js` (ครู), `api.js` (เรียก Apps Script + ลองใหม่อัตโนมัติ), `ui.js` (ไอคอน/โมดัล/วันที่ไทย/ทรงกลมฟ้า)
  - `assets/js/icons.js` ไอคอนแบบทึบหลายสี (SVG sprite)
  - `assets/js/sky.js` พื้นหลังท้องฟ้าจำลอง: มองจาก จ.ชลบุรี (13.36°N, 100.98°E) ทิศตะวันออกเฉียงเหนือ ตำแหน่งดาวคำนวณจาก LST จริง, หมุนได้ 3 ความเร็ว (เวลาจริง / ×60 / ×600), นาฬิกาเล็กมุมซ้ายล่าง (ซ่อนในหน้าใบงาน), เส้นแสงตามเมาส์ · ปรับที่ OBS / VIEW / SPEEDS
  - ทรงกลมฟ้าหมุนในการ์ดต้อนรับ = `UI.armillary()` ใน ui.js (คนละส่วนกับพื้นหลัง)
  - `assets/js/lms-sdk.js` สคริปต์กลางของใบงาน: เก็บคำตอบจาก `data-q`, บันทึกร่าง (เครื่อง + ออนไลน์), ล็อกหลังส่ง, postMessage กับเว็บหลัก
  - `worksheets/*.html` ใบงานแยกไฟล์ เปิดใน iframe · เทมเพลต `_template.html` · ตัวอย่าง Simulation ใน `ws01-celestial-sphere.html` (`LMS.register`)
  - `mock/` โหมดทดลอง (`?mock=1`, หน้าครูรหัส `demo`) — `backend-bundle.js` สร้างจาก Code.gs ห้ามแก้มือ
- Backend (ไม่อยู่ใน repo นี้ เพราะ repo เปิดสาธารณะ): `Code.gs`, `AnswerKeys.gs` (เฉลย — ห้ามใส่ใน repo/HTML เด็ดขาด), `appsscript.json` อยู่ใน Apps Script ของไฟล์ชีต
  สำเนาต้นฉบับอยู่ที่เครื่องครู `E:\4. งานสอน\astronomy-lms\backend` และ `tools/` (ทดสอบ: `node tools/build-mock.js && node tools/test-backend.js`)

## Google Sheets (7 แท็บ — ห้ามเปลี่ยนชื่อ)
1_Students · 2_CheckIn_Codes · 3_Attendance · 4_Assignments (กำหนดส่ง JSON แยกห้อง เช่น `{"default":"2026-12-20 16:30","ม.6/3":"..."}`) · 5_Submissions (+คอลัมน์ หมายเหตุ) · 6_Master_Scores (สร้างใหม่อัตโนมัติ ห้ามพิมพ์ลง) · 7_Drafts (ร่างออนไลน์ 1 แถว/คน/ใบงาน ลบเมื่อส่ง)

## กติกาสำคัญ
- คะแนน: ใช้ "คะแนนครูตรวจ" ถ้ามี ไม่งั้นใช้อัตโนมัติ · เช็คชื่อเต็ม 10 คิดตามสัดส่วนคาบ (รหัสคาบคู่ "คาบ 3, 4" นับ 2 คาบ)
- เกรด 8 ระดับจากร้อยละ (80=4 … <50=0) · "ร" เมื่อมีงานบังคับส่งที่เลยกำหนดและยังไม่ส่ง
- ส่งช้าส่งได้ บันทึก "ส่งช้า" · ครูส่งแทนจากร่าง ใช้เวลาบันทึกร่างล่าสุดเป็นเวลาส่ง
- นักเรียนยืนยันตัวตนด้วย LINE ID Token ที่ Apps Script ตรวจกับ LINE ทุกครั้ง · เขียนข้อมูลผ่าน LockService
- แก้ไฟล์ CSS/JS แล้วเพิ่มเลข `?v=` ใน index.html/admin.html · แก้ใบงานแล้วเพิ่ม `VERSION` ใน config.js (กันแคชมือถือ)
- แก้ Code.gs/AnswerKeys.gs ต้องให้ครูวางใน Apps Script แล้ว Deploy "เวอร์ชันใหม่"
- ธีม: Deep Cosmos (#0B0F19/#111827, ฟ้า #38BDF8, ม่วง #818CF8, ทอง #FBBF24), ฟอนต์ Chakra Petch + IBM Plex Sans Thai
