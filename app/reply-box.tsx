"use client";

import { useRef, useState, type FormEvent } from "react";
import { maxReplyLength, source, type Message } from "../lib/room";

type Result = { status: "idle" | "busy" | "blocked" | "unconfirmed" } | { status: "sent"; url: string };

export function ReplyBox({ author }: { author: string | null }) {
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<Result>({ status: "idle" });
  const submitting = useRef(false);

  if (!author && !draft && result.status === "idle") return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!author || !draft.trim() || draft.length > maxReplyLength || submitting.current) return;
    submitting.current = true;
    setResult({ status: "busy" });
    try {
      const response = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft, author }),
      });
      if (response.status === 201) {
        const comment: Message = await response.json();
        setDraft("");
        setResult({ status: "sent", url: comment.url });
      } else {
        setResult({ status: response.status === 502 ? "unconfirmed" : "blocked" });
      }
    } catch {
      setResult({ status: "unconfirmed" });
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form id="reply" className="reply-box" onSubmit={submit}>
      <label htmlFor="reply-text">เขียนคำตอบ</label>
      <p id="reply-info" className="reply-info">
        {author
          ? <>ข้อความจะเผยแพร่ใน GitHub Issue #{source.issue} ในนาม <strong>{author}</strong></>
          : "ขณะนี้ส่งข้อความจากห้องไม่ได้ ข้อความร่างยังอยู่"}
      </p>
      <textarea id="reply-text" value={draft} onChange={(event) => setDraft(event.target.value)}
        maxLength={maxReplyLength} rows={4} disabled={result.status === "busy"} aria-describedby="reply-info" />
      <div className="reply-actions">
        <span className="reply-count">{draft.length}/{maxReplyLength}</span>
        <button type="submit" disabled={!author || !draft.trim() || result.status === "busy"}>
          {result.status === "busy" ? "กำลังโพสต์…" : "โพสต์ไป GitHub"}
        </button>
      </div>
      <div className="reply-status" role="status">
        {result.status === "sent" && <>โพสต์แล้ว <a href={result.url}>ดูคอมเมนต์บน GitHub</a></>}
        {result.status === "blocked" && <>ส่งไม่ได้ ข้อความร่างยังอยู่ ลองตรวจสถานะห้องหรือ <a href={source.url}>เปิด Issue บน GitHub</a></>}
        {result.status === "unconfirmed" && <>ยืนยันผลการส่งไม่ได้ <a href={source.url}>ตรวจคอมเมนต์บน GitHub</a> ก่อนกดส่งซ้ำ</>}
      </div>
    </form>
  );
}
