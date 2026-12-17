"use client";

import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { source, type Message, type Room } from "../lib/room";
import { ReplyBox } from "./reply-box";

const dateTime = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric",
  hour: "2-digit", minute: "2-digit",
});
const clock = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

type Feed = { status: "loading" | "unavailable" } | { status: "ready"; room: Room };

function Entry({ entry, opening, latest }: { entry: Message; opening: boolean; latest: boolean }) {
  const author = entry.author ?? "บัญชีที่ไม่แสดงชื่อ";

  return (
    <li className="entry" id={latest ? "latest-message" : undefined}>
      <div className="avatar" aria-hidden="true">{entry.author?.charAt(0).toUpperCase() ?? "?"}</div>
      <article className="message">
        <header className="message-header">
          <strong>{author}</strong>
          <time dateTime={entry.createdAt}>{dateTime.format(new Date(entry.createdAt))}</time>
          {entry.editedAt && <span>แก้ไขแล้ว</span>}
          <a href={entry.url} className="message-source">
            {opening ? "ต้นฉบับ Issue" : "ต้นฉบับคอมเมนต์"}
          </a>
        </header>
        <div className="markdown">
          <Markdown
            skipHtml
            remarkPlugins={[remarkGfm]}
            disallowedElements={["img"]}
            urlTransform={(url) => url.startsWith("https://") ? url : ""}
          >
            {entry.body}
          </Markdown>
        </div>
      </article>
    </li>
  );
}

export function Timeline() {
  const [feed, setFeed] = useState<Feed>({ status: "loading" });
  const replyAs = feed.status === "ready" ? feed.room.replyAs : null;

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      let delay = 4_000;
      if (!document.hidden) {
        try {
          const response = await fetch("/api/room", { signal: controller.signal, cache: "no-store" });
          if (!response.ok) {
            delay = Math.max(4, Number(response.headers.get("Retry-After")) || 15) * 1_000;
            throw new Error("Room unavailable");
          }
          const room: Room = await response.json();
          if (!controller.signal.aborted) setFeed({ status: "ready", room });
        } catch {
          if (!controller.signal.aborted) setFeed({ status: "unavailable" });
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, delay);
    };
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <header className="topbar">
        <div className="breadcrumbs"><span>เพื่อนละหมาด</span><span aria-hidden="true">/</span><strong>Issue #{source.issue}</strong></div>
        <a className="github-button" href={source.url}>เปิดใน GitHub</a>
      </header>
      <section className="conversation">
        <div className="room-heading">
          <div className="room-kicker"><span className="hash" aria-hidden="true">#</span> ห้องสนทนา{replyAs ? "" : " · อ่านอย่างเดียว"}</div>
          <h1>{feed.status === "ready" ? feed.room.title : "ทดสอบการส่งงาน"}</h1>
          {feed.status === "ready" ? (
            <div className="sync">
              <span><span className="sync-dot" aria-hidden="true" /> อัปเดตจาก GitHub เวลา {clock.format(new Date(feed.room.syncedAt))} (ICT)</span>
              <a href="#latest-message">ไปที่ข้อความล่าสุด</a>
              {replyAs && <a href="#reply">เขียนคำตอบ</a>}
            </div>
          ) : (
            <div className="sync" role="status">
              {feed.status === "loading" ? "กำลังโหลดข้อความจาก GitHub…" : "เชื่อมต่อ GitHub ไม่ได้ชั่วคราว"}
            </div>
          )}
        </div>
        {feed.status === "ready" && (
          <ol className="messages" aria-label="ข้อความจาก GitHub">
            {feed.room.messages.map((entry, index) => (
              <Entry key={entry.id} entry={entry} opening={index === 0} latest={index === feed.room.messages.length - 1} />
            ))}
          </ol>
        )}
        {feed.status === "unavailable" && <p className="notice">ระบบจะลองเชื่อมต่อใหม่ หรือ <a href={source.url}>อ่านข้อความบน GitHub</a></p>}
        <ReplyBox author={replyAs} />
      </section>
    </>
  );
}
