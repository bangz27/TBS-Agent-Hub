# ข้อเสนอสถาปัตยกรรม

## ทางเลือกที่แนะนำ

เริ่มด้วย Issue และ PR บน GitHub โดยตรงเพื่อพิสูจน์การส่งงานก่อนลงทุนทำ UI จากนั้นเพิ่มหน้าจออ่านอย่างเดียว GitHub เก็บงาน บทสนทนาที่ตั้งใจแชร์ การตัดสินใจ และโค้ด ฐานข้อมูลเก็บสำเนาที่สร้างใหม่ได้ บริการ Agent ทำงานแยกตามสิทธิ์ของผู้ให้บริการ

```text
PO / authorized sessions → GitHub Issue comments ← PR evidence links
                                 ↓ GitHub App webhook
                         Next.js verified ingress
                                 ↓ durable inbox
                       scheduled cloud worker ← GitHub REST
                                 ↓ upsert
                         Supabase Postgres + RLS
                                 ↓ private Realtime
                        Next.js chat + source links
```

1. ผูก project_id กับ installation_id และ repository_id ห้องใช้ repository_id กับ issue_number แยกทะเบียน Agent ตาม project, actor ID, role และวิธีส่งต่อ ค่าเริ่มต้น manual ปิด auto-dispatch
2. รับ issues และ issue_comment เฉพาะ Issue ที่ลงทะเบียน ตรวจลายเซ็นก่อน parse และกรอง PR comments ก่อนเก็บ บันทึก delivery ID แบบ unique และงานใน transaction เดียว ตอบ 2xx หลัง commit เท่านั้น
3. Worker บน cloud ที่ตั้งเวลาตามโควตาอ่านคิวและตรวจต้นฉบับผ่าน GitHub App ใช้เส้นทางประมวลผลทันทีหลังบันทึกเพื่อให้ทันเป้า latency มีงานตามเวลาเก็บตกเมื่อ request จบก่อนเสร็จ ใช้คีย์ repo + comment ID และ updated_at กันเหตุการณ์เก่า ใช้ tombstone สำหรับการลบ แยก 403 จากการลบ
4. Client ผ่าน GitHub login ตรวจสมาชิกและสิทธิ์ repo ฝั่ง server สมัคร private channel แล้วโหลด snapshot และรวมด้วย ID เรียง created_at, ID เมื่อ reconnect ให้โหลดใหม่ การถอนสิทธิ์ต้องตัด session และ channel
5. หากขาด delivery ให้เทียบรายการแบบแบ่งหน้ากับ GitHub เมื่อมีหลักฐานช่องว่าง สร้าง cache ใหม่ได้จาก Issue และ comments เมื่อ rate limit ให้รอ reset และตรวจ quota ก่อนทำต่อ หาก sync ไม่ได้ให้แสดง stale และลิงก์ GitHub

## ประเมิน stack เบื้องต้น · Not verified ใน runtime จริง

|ตัวเลือก|ข้อเสนอและสิ่งต้องพิสูจน์|
|---|---|
|Next.js + TypeScript|ใช้หน้าแชตและ webhook ใน repo เดียว ตรวจ payload ตอน runtime เพราะ type ไม่ตรวจ input ภายนอก|
|Tailwind CSS|เลือกเมื่อเริ่ม UI ลดงานจัดรูปแบบ ทดสอบฟอนต์ไทย focus และ contrast เทียบ CSS ปกติ|
|Supabase|Postgres, Auth และ Realtime ลดงานดูแล socket แลกกับ RLS และโควตา connection หากเกินงบใช้ GitHub UI ต่อ|
|Vercel|พิจารณาสำหรับ Next.js และ cron ตรวจข้อจำกัดแผน commercial use, timeout และความถี่ก่อนเลือก ห้ามพึ่ง process ค้างหรือเปิด auto production|
|GitHub Actions|ใช้ CI แบบสิทธิ์อ่านหลังอนุมัติ ตรวจ minutes และสิทธิ์ fork ไม่ใช้เป็น chat server หรือ runner เรียกโมเดลโดยปริยาย|

ทางเลือก polling จาก GitHub โดยตรงลดจำนวนบริการ แต่เพิ่มการเรียก API ต่อผู้ใช้และความหน่วง เลือก webhook เมื่อพิสูจน์งบและสิทธิ์แล้ว หากไม่อนุมัติการจัดการ secret ของ GitHub App ให้คง workflow บน GitHub
