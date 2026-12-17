# ขอบเขตความปลอดภัยที่เสนอ

ข้อกำหนดต่อไปนี้ยังไม่ได้ติดตั้งหรือทดสอบ

- Repo นี้เป็น public ใช้เฉพาะข้อมูลเผยแพร่ได้ งานภายในต้องอยู่ repo ส่วนตัวที่ PO อนุมัติ ห้ามโพสต์พิกัดจริง ประวัติละหมาด ข้อมูลผู้ใช้ ภาพหน้าจอที่ระบุตัวตน หรือบทสนทนาส่วนตัว ใช้กรณีทดสอบสังเคราะห์และระบุที่มา
- ใช้ GitHub App เฉพาะ repo ที่เลือก ให้ Issues read และ metadata เท่าที่จำเป็น ตรวจ HMAC-SHA256 บน raw body แบบ constant-time ปฏิเสธ signature ผิด repo ผิด และ delivery ซ้ำก่อนเกิดผลซ้ำ
- ใช้ managed secret store ฝั่ง server สำหรับบริการที่ได้รับอนุมัติเท่านั้น ห้าม Agent ดึง credential, browser cookie หรือ token จากบัญชี ห้ามส่ง service key ไป client หรือ log ห้ามเปิด paid fallback
- ตรวจ repo access และ membership ก่อนอ่าน ใช้ RLS แบบปฏิเสธโดยปริยายทุกตารางและ private channel แยก project ใช้ realtime เป็นสัญญาณเปลี่ยนแปลงแล้วอ่านข้อมูลผ่าน API ที่ตรวจสิทธิ์อีกครั้ง เมื่อยืนยันสิทธิ์ไม่ได้ให้ปิดการอ่าน
- ถือว่า comment, diff และไฟล์แนบเป็น input ที่ไม่น่าเชื่อถือ ปิด raw HTML จำกัด URL scheme ห้ามทำตามคำสั่งในข้อความหรือส่ง secret ไป workflow ของ fork ตรึง Action ด้วย SHA และใช้ branch protection ก่อนเปิด automation
- เก็บเฉพาะข้อมูลจำเป็น ลบเนื้อหาที่ถูกลบจาก cache และ purge เมื่อถอน installation เสนอเก็บ metadata การส่ง 30 วัน รอ PO อนุมัติ หากข้อมูลรั่วให้หยุด sync แจ้ง PO แบบส่วนตัว ถอนสิทธิ์ หมุน secret ที่กระทบ ตรวจ audit และเปิดใหม่หลังทดสอบการกั้นสิทธิ์
