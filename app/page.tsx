import { source } from "../lib/room";
import { Timeline } from "./timeline";

export default function Home() {
  return (
    <div className="workspace">
      <aside className="sidebar" aria-label="พื้นที่ทำงาน">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">T</span>
          <div><strong>TBS Agent Hub</strong><small>พื้นที่ทำงานบน GitHub</small></div>
        </div>
        <div className="project">
          <span className="section-label">โปรเจกต์นำร่อง</span>
          <p>เพื่อนละหมาด</p>
          <a className="room-link" href="#timeline">
            <span className="channel-mark" aria-hidden="true">#</span>
            <span>ทดสอบการส่งงาน<small>Issue #{source.issue}</small></span>
          </a>
        </div>
        <div className="sidebar-footer">
          <span className="source-dot" aria-hidden="true" />
          ข้อมูลจาก GitHub
        </div>
      </aside>
      <main className="main" id="timeline">
        <Timeline />
      </main>
    </div>
  );
}
