# ข้อตกลงทั้ง repository

- Human เป็น Product Owner อนุมัติขอบเขต สถาปัตยกรรม งบ merge และ production แยกกัน Codex Cloud เป็น Technical Lead จัดคิวและตรวจหลักฐาน Claude Code รับผิดชอบการพัฒนา Google Antigravity ตรวจ QA ความปลอดภัยและ UI/UX ตำแหน่งเหล่านี้ไม่ยืนยันการเชื่อมต่อ
- Phase 0 แก้เอกสารเท่านั้น ห้ามเริ่มแอปจน PO อนุมัติ architecture ใน GitHub ห้าม merge หรือ deploy production โดยไม่มีการอนุมัติเฉพาะ
- Understand → Inspect → Analyze → Plan → Minimal Change → Test → Verify → STOP
- ก่อนทุก action ระบุหลักฐานที่รองรับ ตรวจ Issue, base SHA, git status และข้อจำกัด รักษางานเดิม ใช้ checkout บน cloud ไม่ต้องใช้ Windows ของ PO ห้าม retry จนมีข้อมูลใหม่และระบุสิ่งที่เปลี่ยน
- ใช้ branch และ PR เฉพาะงาน ตรวจ diff, ลิงก์ และชุดทดสอบที่เกี่ยวข้อง รายงานคำสั่ง ผล ข้อจำกัด และ SHA ตาม [protocol](docs/AGENT_PROTOCOL.md) ห้ามใช้ mock ยืนยัน integration
- GitHub เป็นแหล่งข้อมูลหลัก ใช้เฉพาะช่องทางทางการตามสิทธิ์ ห้ามอ่านหรือส่งต่อ credential/token ห้ามหลบข้อจำกัดหรือเปิด API มีค่าใช้จ่ายเอง ตรวจ [security](docs/SECURITY.md) ก่อนส่งข้อมูลออก
