"use client";

import { useEffect, useRef, useState } from "react";
import { useActive } from "./useActive";

// How a GFS read survives a dead chunkserver. It follows the code: the master
// only lists servers it believes are alive, the client tries the listed
// copies in order, and three missed heartbeats mark a server dead. One that
// comes back is listed again after its next heartbeat. Heartbeats are 30 s
// apart in the real thing and about 2 s apart here.

const NAMES = ["A", "B", "C"];
const BEAT_MS = 1900;
const BEAT_TRAVEL_MS = 700;
const LIMIT = 3;

type Point = { x: number; y: number };
type Kind = "ask" | "answer" | "try" | "refused" | "data" | "rest";
type Step = { kind: Kind; server: number; ms: number };

const MASTER = { x: 16, y: 18, w: 152, h: 86 };
const CLIENT = { x: 16, y: 228, w: 112, h: 62 };
const SERVER = { x: 340, w: 124, h: 82 };
const SERVER_Y = [14, 119, 224];

const clientTop: Point = { x: 72, y: CLIENT.y };
const masterBottom: Point = { x: 72, y: MASTER.y + MASTER.h };
const clientSide = (i: number): Point => ({ x: CLIENT.x + CLIENT.w, y: 248 + i * 11 });
const serverData = (i: number): Point => ({ x: SERVER.x, y: SERVER_Y[i] + 58 });
const serverBeat = (i: number): Point => ({ x: SERVER.x, y: SERVER_Y[i] + 20 });
const masterSide = (i: number): Point => ({ x: MASTER.x + MASTER.w, y: 39 + i * 22 });

const REST: Step = { kind: "rest", server: -1, ms: 900 };

function route({ kind, server }: Step): [Point, Point] | null {
  if (kind === "ask") return [clientTop, masterBottom];
  if (kind === "answer") return [masterBottom, clientTop];
  if (kind === "try") return [clientSide(server), serverData(server)];
  if (kind === "data") return [serverData(server), clientSide(server)];
  return null;
}

function listing(servers: number[]): string {
  const names = servers.map((i) => NAMES[i]);
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export default function ReadPath() {
  const box = useRef<HTMLDivElement>(null);
  const packet = useRef<SVGCircleElement>(null);
  const beats = useRef<(SVGCircleElement | null)[]>([]);
  const active = useActive(box);

  const sim = useRef({
    up: [true, true, true],
    missed: [0, 0, 0],
    listed: [0, 1, 2],
    step: REST,
    started: 0,
    clock: 0,
    nextBeat: 400,
    beatAt: [null, null, null] as (number | null)[],
    gotChunk: false,
    text: "Client reads chunk 7",
  });
  const [view, setView] = useState({
    up: [true, true, true],
    missed: [0, 0, 0],
    step: REST,
    gotChunk: false,
    text: "Client reads chunk 7",
  });

  const show = () => {
    const { up, missed, step, gotChunk, text } = sim.current;
    setView({ up: [...up], missed: [...missed], step, gotChunk, text });
  };

  useEffect(() => {
    if (!active) return;
    const s = sim.current;
    const begin = (kind: Kind, server: number, ms: number, text: string) => {
      s.step = { kind, server, ms };
      s.started = s.clock;
      s.text = text;
    };

    const advance = () => {
      const { kind, server } = s.step;
      if (kind === "rest") {
        s.gotChunk = false;
        begin("ask", -1, 750, "Client asks the master for chunk 7");
      } else if (kind === "ask") {
        s.listed = [0, 1, 2].filter((i) => s.missed[i] < LIMIT);
        begin("answer", -1, 750, s.listed.length ? `Master: it is on ${listing(s.listed)}` : "Master: no live servers");
      } else if (kind === "answer" && s.listed.length === 0) {
        begin("rest", -1, 1600, "The read fails: no copy is up");
      } else if (kind === "answer") {
        begin("try", s.listed[0], 700, `Client asks ${NAMES[s.listed[0]]} for the chunk`);
      } else if (kind === "try" && s.up[server]) {
        begin("data", server, 900, `${NAMES[server]} sends chunk 7`);
      } else if (kind === "try") {
        begin("refused", server, 800, `${NAMES[server]} does not answer`);
      } else if (kind === "refused") {
        const then = s.listed[s.listed.indexOf(server) + 1];
        if (then === undefined) begin("rest", -1, 1600, "The read fails: every copy is down");
        else begin("try", then, 700, `So it tries the copy on ${NAMES[then]}`);
      } else {
        s.gotChunk = true;
        begin("rest", -1, 1300, `Chunk 7 read from ${NAMES[server]}`);
      }
    };

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      s.clock += Math.min(now - last, 50);
      last = now;
      let changed = false;

      if (s.clock - s.started > s.step.ms) {
        advance();
        changed = true;
      }

      if (s.clock > s.nextBeat) {
        s.nextBeat = s.clock + BEAT_MS;
        s.up.forEach((up, i) => {
          if (up) s.beatAt[i] = s.clock;
          else if (s.missed[i] < LIMIT) s.missed[i] += 1;
        });
        changed = true;
      }

      s.beatAt.forEach((at, i) => {
        const dot = beats.current[i];
        if (at === null || !dot) return;
        const t = (s.clock - at) / BEAT_TRAVEL_MS;
        if (t >= 1) {
          s.beatAt[i] = null;
          dot.style.opacity = "0";
          if (s.missed[i] > 0) {
            s.missed[i] = 0;
            changed = true;
          }
          return;
        }
        const from = serverBeat(i);
        const to = masterSide(i);
        dot.setAttribute("cx", (from.x + (to.x - from.x) * t).toFixed(1));
        dot.setAttribute("cy", (from.y + (to.y - from.y) * t).toFixed(1));
        dot.style.opacity = "1";
      });

      const path = route(s.step);
      const dot = packet.current;
      if (dot) {
        if (path) {
          const raw = Math.min((s.clock - s.started) / s.step.ms, 1);
          const t = raw < 0.5 ? 2 * raw * raw : 1 - (-2 * raw + 2) ** 2 / 2;
          dot.setAttribute("cx", (path[0].x + (path[1].x - path[0].x) * t).toFixed(1));
          dot.setAttribute("cy", (path[0].y + (path[1].y - path[0].y) * t).toFixed(1));
        }
        dot.style.opacity = path ? "1" : "0";
      }

      if (changed) show();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const toggle = (i: number) => {
    const s = sim.current;
    s.up[i] = !s.up[i];
    if (!s.up[i]) s.beatAt[i] = null;
    const dot = beats.current[i];
    if (dot) dot.style.opacity = "0";
    if (!active) {
      // Reduced motion: jump straight to where things settle.
      s.missed = s.up.map((up) => (up ? 0 : LIMIT));
      const first = s.up.indexOf(true);
      s.gotChunk = first >= 0;
      s.step = first >= 0 ? { kind: "data", server: first, ms: 0 } : REST;
      s.text = first >= 0 ? `Chunk 7 is read from ${NAMES[first]}` : "The read fails: every copy is down";
    }
    show();
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    toggle(i);
  };

  const { up, missed, step, gotChunk, text } = view;
  const onMaster = step.kind === "ask" || step.kind === "answer";

  return (
    <div className="fig-panel" ref={box}>
      <svg className="fig-svg" viewBox="0 0 480 320" role="group" aria-label="A file read in the Google File System: one master, three chunkservers that each hold a copy of chunk 7, and a client.">
        {NAMES.map((name, i) => {
          const a = serverBeat(i);
          const b = masterSide(i);
          return <line key={name} className="wire wire-beat" data-off={!up[i]} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
        })}
        {NAMES.map((name, i) => {
          const a = clientSide(i);
          const b = serverData(i);
          const mine = step.server === i;
          return (
            <line
              key={name}
              className="wire"
              data-on={mine && (step.kind === "try" || step.kind === "data")}
              data-bad={mine && step.kind === "refused"}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
            />
          );
        })}
        <line className="wire" data-on={onMaster} x1={clientTop.x} y1={clientTop.y} x2={masterBottom.x} y2={masterBottom.y} />

        <rect className="node" x={MASTER.x} y={MASTER.y} width={MASTER.w} height={MASTER.h} rx={5} />
        <text className="node-name" x={MASTER.x + 12} y={43}>
          master
        </text>
        {NAMES.map((name, i) => {
          const state = missed[i] >= LIMIT ? "dead" : missed[i] > 0 ? "late" : "alive";
          const label = state === "dead" ? "dead" : state === "late" ? `${missed[i]}/${LIMIT}` : "ok";
          return (
            <text key={name} className="pulse" data-state={state} x={MASTER.x + MASTER.w - 12} y={43 + i * 22} textAnchor="end">
              {name} {label}
            </text>
          );
        })}

        <rect className="node" x={CLIENT.x} y={CLIENT.y} width={CLIENT.w} height={CLIENT.h} rx={5} />
        <text className="node-name" x={CLIENT.x + 12} y={CLIENT.y + 36}>
          client
        </text>
        <rect className="chunk" data-hot={gotChunk} data-slot={!gotChunk} x={CLIENT.x + CLIENT.w - 28} y={CLIENT.y + 24} width={14} height={14} rx={2} />

        {NAMES.map((name, i) => (
          <g
            key={name}
            className="server"
            data-up={up[i]}
            role="button"
            tabIndex={0}
            aria-label={`Chunkserver ${name} is ${up[i] ? "up. Stop it." : "down. Start it."}`}
            onClick={() => toggle(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <rect className="node" x={SERVER.x} y={SERVER_Y[i]} width={SERVER.w} height={SERVER.h} rx={5} />
            <text className="node-name" x={SERVER.x + 12} y={SERVER_Y[i] + 24}>
              server {name}
            </text>
            {[0, 1, 2, 3, 4].map((n) => (
              <rect key={n} className="chunk" data-hot={n === 2} x={SERVER.x + 12 + n * 22} y={SERVER_Y[i] + 34} width={12} height={12} rx={2} />
            ))}
            <text className="node-state" x={SERVER.x + 12} y={SERVER_Y[i] + 68}>
              {up[i] ? "up" : "down"}
            </text>
            <text className="node-action" x={SERVER.x + SERVER.w - 12} y={SERVER_Y[i] + 68} textAnchor="end">
              {up[i] ? "stop" : "start"}
            </text>
          </g>
        ))}

        {NAMES.map((name, i) => (
          <circle
            key={name}
            ref={(el) => {
              beats.current[i] = el;
            }}
            className="beat"
            r={2.4}
            style={{ opacity: 0 }}
          />
        ))}
        <circle ref={packet} className="packet" data-kind={step.kind} r={4.5} style={{ opacity: 0 }} />
      </svg>
      <p className="fig-readout">
        <span className="fig-result">{text}</span>
      </p>
    </div>
  );
}
