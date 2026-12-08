import { SparklesIcon } from "lucide-react";
import { AbsoluteFill } from "remotion";
import { VIEW_SWITCH } from "../../howto/app";
import { ReportPage } from "../../howto/report";
import { alpha, Camera, Cursor, io, pop, Sfx, T, useLocal } from "../../howto/ui";
import { Backdrop, BrandMark, C, fontFamily, SceneShell, Words } from "../../launch/kit";
import { CHAT, ChatView, CLIENT_TEXTS, MAPS_ICON, Phone, REPLY, ROUTE_ICON, SEND, streamFrames, type Text, type Turn, turnHeight, WEB_ICON } from "./parts";
import { Beat } from "../kit";
import { wordFrame } from "./timeline";

// --- The conversation -----------------------------------------------------------------------

const Q1 = "How long is the drive to Harbour Exchange Tower at 8 a.m.?";
const Q2 = "Is there a Costco nearby?";
const Q3 = "What are the property taxes here?";
const Q4 = "Write a quick text to Jordan with all of this.";

const PAST = -1000;
/** A turn not asked yet in this scene. */
const NEVER = Number.POSITIVE_INFINITY;

/** The four turns; `at` sets when each is sent in this scene (PAST: already there, NEVER: not yet). */
function turns({ t1 = NEVER, t2 = NEVER, t3 = NEVER, t4 = NEVER, mapsAt = PAST, glow = 0, copiedAt }: { t1?: number; t2?: number; t3?: number; t4?: number; mapsAt?: number; glow?: number; copiedAt?: number }): Turn[] {
  return [
    {
      at: t1,
      question: Q1,
      traces: [{ icon: ROUTE_ICON, running: "Routing to Harbour Exchange Tower by drive", done: "34 min by drive to Harbour Exchange Tower (27 km)", doneAt: mapsAt }],
      answer: "About **34 minutes** by car on a weekday at 8 a.m., **27 km**, mostly on the QEW. Off-peak, it's closer to 24 minutes, from Google Maps.",
      answerAt: mapsAt + 6,
      per: 1.1,
      answerH: 75,
    },
    {
      at: t2,
      question: Q2,
      traces: [{ icon: MAPS_ICON, running: "Searching Google Maps for “Costco”", done: "Searched Google Maps for “Costco” · 3 places", doneAt: t2 + 22 }],
      answer: "Yes. The closest Costco is **9 minutes** by car, with two more within 20 minutes. A full-size supermarket is a **6-minute walk** away.",
      answerAt: t2 + 26,
      per: 0.9,
      answerH: 75,
      glow,
    },
    {
      at: t3,
      question: Q3,
      traces: [{ icon: WEB_ICON, running: "Searching the web", done: "Searched the web for “Maple Cove residential tax rate 2026”", doneAt: t3 + 20 }],
      answer: "Maple Cove's 2026 residential rate is about **0.68%** of assessed value. For a home assessed near $1.05 million, that's roughly **$7,100 a year**, from the town's website.",
      answerAt: t3 + 24,
      per: 0.9,
      source: { label: "maplecove.ca", at: t3 + 24 + streamFrames("x ".repeat(28), 0.9) },
      answerH: 75,
      glow,
    },
    { at: t4, question: Q4, answer: REPLY.replace(/\n• /g, "\n• "), answerAt: t4 + 8, per: 0.55, answerH: 180, copiedAt },
  ];
}

const TOPS = (() => {
  const h = turns({}).map(turnHeight);
  return h.map((_, i) => h.slice(0, i).reduce((s, x) => s + x, 0));
})();
/** Scroll that brings the bottom of turn `i` into view above the composer. */
const scrollTo = (i: number) => Math.max(0, TOPS[i] + turnHeight(turns({})[i]) - (CHAT.threadH - 30));
const COMPOSER = { x: CHAT.x + 320, y: SEND.y };

// --- 1 · Hook: the client's texts at 9 PM --------------------------------------------------------

export function HookScene() {
  const id = "hook";
  const { frame } = useLocal();
  const pm = wordFrame(id, "pm", 20);
  const your = wordFrame(id, "your", 46);
  const client = wordFrame(id, "client", 49);
  const has = wordFrame(id, "has", 58);
  const q1 = wordFrame(id, "questions", 65);
  const a = wordFrame(id, "a", 96);
  const lot = wordFrame(id, "lot", 99);
  const of = wordFrame(id, "of", 104);
  const q2 = wordFrame(id, "questions", 109, 1);
  // Texts land faster and faster.
  const ats = [10, 32, 54, 74, 90, 103, 113];
  const texts: Text[] = CLIENT_TEXTS.map((t, i) => ({ ...t, at: ats[i] }));
  const phone = pop(frame, 0, 16);
  const buzz = ats.reduce((m, f) => m + (frame >= f && frame < f + 8 ? Math.sin((frame - f) * 3.2) * (8 - (frame - f)) * 0.6 : 0), 0);
  return (
    <SceneShell exit={8}>
      <Backdrop dark glow={C.red} glowAt="72% 50%" />
      <div style={{ position: "absolute", left: 170, top: 250, width: 880, color: "#fff", fontFamily }}>
        <Beat words={[{ w: "9", at: 6 }, { w: "PM.", at: pm }]} style={{ fontSize: 170, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1 }} />
        <Beat
          words={[
            { w: "Your", at: your },
            { w: "client", at: client },
            { w: "has", at: has },
            { w: "questions.", at: q1 },
          ]}
          style={{ marginTop: 50, fontSize: 76, fontWeight: 750, letterSpacing: "-0.045em" }}
        />
        <Beat
          words={[
            { w: "A", at: a },
            { w: "lot", at: lot, color: "#ff5a4f", pop: true },
            { w: "of", at: of },
            { w: "questions.", at: q2 },
          ]}
          style={{ marginTop: 6, fontSize: 76, fontWeight: 750, letterSpacing: "-0.045em" }}
        />
      </div>
      <div style={{ position: "absolute", left: 1210 + buzz, top: 100 + (1 - phone) * 700, rotate: `${-3 + buzz * 0.15}deg` }}>
        <Phone texts={texts} />
      </div>
      <Sfx at={0} name="whoosh" volume={0.25} />
      {ats.map((f, i) => (
        <Sfx key={f} at={f} name="snapchat-notification" volume={i < 2 ? 0.2 : 0.13} />
      ))}
      <Sfx at={lot - 2} name="whip" volume={0.25} />
    </SceneShell>
  );
}

// --- 2 · Open Chat and ask ------------------------------------------------------------------

export function AskScene() {
  const id = "ask";
  const { frame } = useLocal();
  const chat = wordFrame(id, "chat", 19);
  const ask = wordFrame(id, "ask", 86);
  const how = wordFrame(id, "how", 120);
  const maps = wordFrame(id, "maps", 208);
  const google = wordFrame(id, "google", 241);
  const typeAt = Math.max(ask + 8, how - 22);
  const send = typeAt + Math.ceil(Q1.length * 1.0) + 6;
  const done = Math.max(maps, send + 34);
  const view = io(frame, chat + 1, chat + 10);
  const chatO = io(frame, chat + 3, chat + 14);
  const list = turns({ t1: send, mapsAt: done });
  const glow = io(frame, google - 4, google + 6) * (1 - io(frame, google + 40, google + 56));
  list[0].glow = glow;
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 1320, y: 420, s: 1.3 },
          { at: chat + 30, x: 960, y: 560, s: 1.0, dur: 30 },
          { at: ask + 14, x: 960, y: 640, s: 1.32, dur: 34 },
        ]}
      >
        <ReportPage viewPick={view}>
          {chatO > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: chatO }}>
              <ChatView turns={list} draft={Q1} draftAt={typeAt} sendAt={send} per={1.0} empty={1 - io(frame, send - 4, send + 6)} />
            </div>
          )}
        </ReportPage>
        <Cursor
          appear={0}
          hideAt={send + 16}
          stops={[
            { at: 0, x: 1420, y: 520 },
            { at: chat - 1, x: VIEW_SWITCH.chatX, y: VIEW_SWITCH.y, dur: 18 },
            { at: ask - 1, x: COMPOSER.x, y: COMPOSER.y, dur: 26 },
            { at: send - 1, x: SEND.x, y: SEND.y, dur: 16 },
          ]}
          clicks={[chat, ask, send]}
        />
      </Camera>
      <Sfx at={send + 2} name="whoosh" volume={0.14} />
      <Sfx at={done} name="switch" volume={0.16} />
    </SceneShell>
  );
}

// --- 3 · More questions, with sources ------------------------------------------------------

export function MoreScene() {
  const id = "more";
  const { frame } = useLocal();
  const costco = wordFrame(id, "costco", 22);
  const what = wordFrame(id, "what", 71);
  const every = wordFrame(id, "every", 124);
  const from = wordFrame(id, "from", 186);
  const send2 = Math.max(costco - 2, Math.ceil(Q2.length * 0.6) + 4);
  const type3 = send2 + 34;
  const send3 = Math.max(what + 4, type3 + Math.ceil(Q3.length * 0.6) + 4);
  const glow = io(frame, every + 2, every + 12) * (1 - io(frame, from + 30, from + 46));
  const list = turns({ t1: PAST, t2: send2, t3: send3, glow });
  const scroll = io(frame, send2, send2 + 16, 0, scrollTo(1)) + io(frame, send3, send3 + 16, 0, scrollTo(2) - scrollTo(1));
  const draft = frame < send2 ? Q2 : Q3;
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 640, s: 1.32 },
          { at: every + 14, x: 880, y: 690, s: 1.6, dur: 30 },
          { at: from + 40, x: 960, y: 640, s: 1.32, dur: 30 },
        ]}
      >
        <ReportPage viewPick={1}>
          <ChatView turns={list} scroll={scroll} draft={draft} draftAt={frame < send2 ? 0 : type3} sendAt={frame < send2 ? send2 : send3} per={0.6} />
        </ReportPage>
        <Cursor
          appear={0}
          hideAt={send3 + 14}
          stops={[
            { at: 0, x: SEND.x - 60, y: SEND.y + 50 },
            { at: send2 - 1, x: SEND.x, y: SEND.y, dur: 14 },
            { at: send3 - 1, x: SEND.x, y: SEND.y, dur: 14 },
          ]}
          clicks={[send2, send3]}
        />
      </Camera>
      <Sfx at={send2 + 2} name="whoosh" volume={0.12} />
      <Sfx at={send3 + 2} name="whoosh" volume={0.12} />
      <Sfx at={every + 4} name="ding" volume={0.2} />
    </SceneShell>
  );
}

// --- 4 · Write the reply, send it ------------------------------------------------------------

export function ReplyScene() {
  const id = "reply";
  const { frame } = useLocal();
  const write = wordFrame(id, "write", 30);
  const copy = wordFrame(id, "copy", 70);
  const send = wordFrame(id, "send", 93);
  const done = wordFrame(id, "done", 117);
  const sendQ = Math.max(write + 2, Math.ceil(Q4.length * 0.55) + 4);
  const streamEnd = sendQ + 8 + streamFrames(REPLY, 0.55);
  const copied = Math.max(copy + 4, streamEnd + 4);
  const list = turns({ t1: PAST, t2: PAST, t3: PAST, t4: sendQ, copiedAt: copied });
  const scroll = scrollTo(2) + io(frame, sendQ, sendQ + 18, 0, scrollTo(3) - scrollTo(2));
  const copyAt = { x: CHAT.x + 34, y: 234 + CHAT.threadTop + 24 + TOPS[3] - scrollTo(3) + 58 + 22 + 180 + 23 };
  const phoneIn = io(frame, send - 8, send + 8);
  const sent = send + 4;
  const texts: Text[] = [
    ...CLIENT_TEXTS.map((t) => ({ ...t, at: PAST })),
    { from: "me", text: REPLY, at: sent, lines: 9 },
    { from: "client", text: "Amazing, thank you!! Saturday works", at: done + 14, lines: 2 },
  ];
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 640, s: 1.32 },
          { at: send + 10, x: 960, y: 560, s: 1.0, dur: 24 },
        ]}
      >
        <ReportPage viewPick={1}>
          <ChatView turns={list} scroll={scroll} draft={Q4} draftAt={0} sendAt={sendQ} per={0.55} />
        </ReportPage>
        <Cursor
          appear={0}
          hideAt={copied + 16}
          stops={[
            { at: 0, x: SEND.x - 40, y: SEND.y + 40 },
            { at: sendQ - 1, x: SEND.x, y: SEND.y, dur: 12 },
            { at: copied - 1, x: copyAt.x, y: copyAt.y, dur: 18 },
          ]}
          clicks={[sendQ, copied]}
        />
      </Camera>
      <AbsoluteFill style={{ background: alpha("#0c0c0b", 0.45 * phoneIn) }} />
      <div style={{ position: "absolute", left: 1150 + (1 - phoneIn) * 900, top: 90, rotate: `${-2 * phoneIn}deg`, scale: "1.04" }}>
        <Phone texts={texts} delivered={sent + 10} />
      </div>
      <Sfx at={sendQ + 2} name="whoosh" volume={0.12} />
      <Sfx at={send - 8} name="whoosh" volume={0.2} />
      <Sfx at={sent} name="whip" volume={0.18} />
      <Sfx at={done + 14} name="snapchat-notification" volume={0.2} />
    </SceneShell>
  );
}

// --- 5 · Call to action ----------------------------------------------------------------------

export function CtaScene() {
  const id = "cta";
  const { frame } = useLocal();
  const chat = wordFrame(id, "chat", 28);
  const every = wordFrame(id, "every", 56);
  const url = every + 50;
  const glyph = pop(frame, chat - 2, 12);
  return (
    <SceneShell exit={10}>
      <Backdrop dark glow={C.red} glowAt="50% 50%" />
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, color: "#fff", fontFamily }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <BrandMark size={84} at={0} dark />
          <div style={{ fontSize: 64, fontWeight: 750, letterSpacing: "-0.04em", opacity: io(frame, 6, 18) }}>Areaview</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ width: 120, height: 120, background: alpha(T.red, 0.18), border: `1px solid ${alpha(T.red, 0.5)}`, display: "flex", alignItems: "center", justifyContent: "center", scale: String(glyph), rotate: `${(1 - glyph) * -30}deg` }}>
            <SparklesIcon size={64} color="#ff5a4f" />
          </div>
          <Words text="Chat" at={chat} style={{ fontSize: 150, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1 }} />
        </div>
        <Words text="Every answer, one question away." at={every} stagger={4} accentWords={["one"]} accent="#ff5a4f" style={{ fontSize: 46, fontWeight: 600, letterSpacing: "-0.02em", color: alpha("#ffffff", 0.85), justifyContent: "center" }} />
        <div style={{ marginTop: 18, padding: "14px 30px", border: `1px solid ${alpha("#ffffff", 0.2)}`, background: alpha("#ffffff", 0.06), fontSize: 34, fontWeight: 600, opacity: io(frame, url, url + 12), translate: `0 ${(1 - io(frame, url, url + 12)) * 20}px` }}>
          areaview.co
        </div>
      </AbsoluteFill>
      <Sfx at={chat - 2} name="whoosh" volume={0.25} />
      <Sfx at={chat + 8} name="ding" volume={0.22} />
    </SceneShell>
  );
}
