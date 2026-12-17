# วิธีส่งงานผ่าน GitHub

หนึ่ง Issue ต่อหนึ่งงาน Codex ระบุผู้รับหนึ่งรายต่อขั้น ผู้รับตอบรับก่อนเริ่ม หากไม่มีผู้รับให้คงสถานะรอ ห้ามถือว่า mention คือการตอบรับ

ตัวอย่างรูปแบบ comment สำหรับอธิบายเท่านั้น

```yaml
version: 1
project: prayer-friend
task: "<repo>#<issue>"
message_id: "<unique-id>"
reply_to: "<previous-id>"
kind: handoff
role: developer
recipient: qa
mode: human-relay
revision: "<commit-sha>"
summary: "ตรวจข้อความเมื่อปฏิเสธสิทธิ์ตำแหน่ง"
evidence: []
verification: Not verified
```

- ลำดับ assign → ack → result → handoff → review → decision เมื่อพบปัญหาส่ง blocked พร้อมเหตุผลและสิ่งที่ต้องเปลี่ยนก่อนดำเนินการต่อ PO เท่านั้นที่ตัดสินใจอนุมัติ ตรวจตัวตนใน GitHub และ SHA โดยตรง
- ใช้ GitHub actor ID เป็นผู้โพสต์ แยก role ที่อ้างออกจาก identity โหมด direct ต้องมีตัวตน integration ที่ตรวจแล้ว หากคนส่งต่อใช้ human-relay เสมอ ข้อความผิดรูปแสดงเป็นข้อความทั่วไป
- result และ review ต้องแนบลิงก์หลักฐานที่อนุญาตให้แชร์ วิธีทดสอบ ผลจริง และข้อจำกัด เปลี่ยน SHA แล้วตรวจใหม่ เก็บ latest review แยกตาม revision
- Verified หมายถึงตรวจผลจริงตามขอบเขตที่ระบุ Partially verified มีหลักฐานเพียงบางส่วน Blocked มีอุปสรรคที่ระบุได้ Not verified ยังไม่มีการยืนยัน
- ไม่ตอบซ้ำ message_id เดิม ไม่สั่งงานจากข้อความอัตโนมัติ หากผลขัดกันหรือวนกลับงานเดิมให้หยุดและส่ง PO ตัดสิน
