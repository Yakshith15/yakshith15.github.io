"use client";

import { useEffect, useRef, useState } from "react";
import { useActive } from "./useActive";

// How a new version reaches the homelab. Image Updater polls the registry
// for a new digest and commits it to Git; Argo CD syncs the cluster to Git.
// Nothing is public: my own devices reach the cluster over Tailscale.

type Point = { x: number; y: number };
type Kind = "idle" | "pull" | "commit" | "sync" | "start" | "stop";
type Pod = { version: number; state: "running" | "starting" | "stopping" } | null;

const MS: Record<Kind, number> = { idle: 5200, pull: 1000, commit: 1400, sync: 900, start: 1100, stop: 900 };
const ORDER: Kind[] = ["idle", "pull", "commit", "sync", "start", "stop"];
const SLOT_X = [190, 278];
const POD = { y: 246, w: 80, h: 42 };

const route = (kind: Kind, slot: number): Point[] | null => {
  if (kind === "pull") return [{ x: 128, y: 74 }, { x: 190, y: 74 }];
  if (kind === "commit") return [{ x: 264, y: 99 }, { x: 264, y: 127 }, { x: 72, y: 127 }, { x: 72, y: 151 }];
  if (kind === "sync") return [{ x: 128, y: 181 }, { x: 190, y: 181 }];
  if (kind === "start") {
    const x = SLOT_X[slot] + POD.w / 2;
    return [{ x: 264, y: 206 }, { x: 264, y: 226 }, { x, y: 226 }, { x, y: POD.y }];
  }
  return null;
};

function along(points: Point[], t: number): Point {
  const lengths = points.slice(1).map((p, i) => Math.abs(p.x - points[i].x) + Math.abs(p.y - points[i].y));
  let left = t * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const k = lengths[i] ? left / lengths[i] : 0;
      return { x: points[i].x + (points[i + 1].x - points[i].x) * k, y: points[i].y + (points[i + 1].y - points[i].y) * k };
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}

const draw = (points: Point[]) => points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");

const say: Record<Kind, (v: number) => string> = {
  idle: (v) => `App v${v} is running`,
  pull: (v) => `1. Image Updater finds v${v + 1}`,
  commit: () => "2. It commits the new digest to Git",
  sync: () => "3. Argo CD sees the commit and syncs",
  start: (v) => `4. v${v + 1} starts next to v${v}`,
  stop: (v) => `5. v${v + 1} is ready, so v${v} stops`,
};

export default function DeployFlow() {
  const box = useRef<HTMLDivElement>(null);
  const packet = useRef<SVGCircleElement>(null);
  const active = useActive(box);
  const sim = useRef({ kind: "idle" as Kind, clock: 0, started: -3200, version: 3, slot: 0 });
  const [view, setView] = useState({ kind: "idle" as Kind, version: 3, slot: 0 });

  const show = () => {
    const { kind, version, slot } = sim.current;
    setView({ kind, version, slot });
  };

  useEffect(() => {
    if (!active) return;
    const s = sim.current;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      s.clock += Math.min(now - last, 50);
      last = now;
      if (s.clock - s.started > MS[s.kind]) {
        if (s.kind === "stop") {
          s.version += 1;
          s.slot = 1 - s.slot;
        }
        s.kind = ORDER[(ORDER.indexOf(s.kind) + 1) % ORDER.length];
        s.started = s.clock;
        show();
      }
      const path = route(s.kind, 1 - s.slot);
      const dot = packet.current;
      if (dot) {
        if (path) {
          const p = along(path, Math.min((s.clock - s.started) / MS[s.kind], 1));
          dot.setAttribute("cx", p.x.toFixed(1));
          dot.setAttribute("cy", p.y.toFixed(1));
        }
        dot.style.opacity = path ? "1" : "0";
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const ship = () => {
    const s = sim.current;
    if (s.kind !== "idle") return;
    if (active) {
      s.started = s.clock - MS.idle;
      return;
    }
    // Reduced motion: show the result without the trip.
    s.version += 1;
    s.slot = 1 - s.slot;
    show();
  };

  const { kind, version, slot } = view;
  const pods: Pod[] = [null, null];
  pods[slot] = { version, state: kind === "stop" ? "stopping" : "running" };
  if (kind === "start") pods[1 - slot] = { version: version + 1, state: "starting" };
  if (kind === "stop") pods[1 - slot] = { version: version + 1, state: "running" };

  const wire = (k: Kind, points: Point[] | null) =>
    points && <path key={k} className="wire" data-on={kind === k} d={draw(points)} />;

  return (
    <div className="fig-panel" ref={box}>
      <svg className="fig-svg" viewBox="0 0 480 320" role="img" aria-label="A new app version going from the image registry to Git, and from Git to the cluster through Argo CD. My own devices reach the cluster over Tailscale.">
        <rect className="frame" x={168} y={14} width={296} height={292} rx={7} />
        <text className="frame-name" x={182} y={35}>
          k3s on a laptop
        </text>

        {wire("pull", route("pull", 0))}
        {wire("commit", route("commit", 0))}
        {wire("sync", route("sync", 0))}
        {wire("start", route("start", 1 - slot))}

        <rect className="node" data-on={kind === "pull"} x={16} y={44} width={112} height={60} rx={5} />
        <text className="node-name node-centre" x={72} y={74}>
          registry
        </text>
        <rect className="node" data-on={kind === "commit" || kind === "sync"} x={16} y={151} width={112} height={60} rx={5} />
        <text className="node-name node-centre" x={72} y={181}>
          Git
        </text>
        <rect className="node" data-on={kind === "pull" || kind === "commit"} x={190} y={49} width={148} height={50} rx={5} />
        <text className="node-name node-centre" x={264} y={74}>
          Image Updater
        </text>
        <text className="node-note" x={348} y={78}>
          polls for images
        </text>
        <rect className="node" data-on={kind === "sync" || kind === "start"} x={190} y={156} width={148} height={50} rx={5} />
        <text className="node-name node-centre" x={264} y={181}>
          Argo CD
        </text>
        <text className="node-note" x={348} y={185}>
          syncs from Git
        </text>

        <path className="wire" d="M128 267H168" />
        <rect className="node" x={16} y={POD.y} width={112} height={POD.h} rx={5} />
        <text className="node-name node-centre" x={72} y={POD.y + POD.h / 2}>
          my devices
        </text>
        <text className="node-note" x={72} y={304} textAnchor="middle">
          over Tailscale
        </text>

        {pods.map((pod, i) => (
          <g key={i} className="pod" data-state={pod?.state ?? "empty"}>
            <rect className="node" x={SLOT_X[i]} y={POD.y} width={POD.w} height={POD.h} rx={5} />
            {pod && (
              <text className="node-name node-centre" x={SLOT_X[i] + POD.w / 2} y={POD.y + POD.h / 2}>
                app v{pod.version}
              </text>
            )}
          </g>
        ))}
        <g className="pod" data-state="other">
          <rect className="node" x={366} y={POD.y} width={POD.w} height={POD.h} rx={5} />
          <text className="node-name node-centre" x={406} y={POD.y + POD.h / 2}>
            minio
          </text>
        </g>
        <circle ref={packet} className="packet" data-kind="data" r={4.5} style={{ opacity: 0 }} />
      </svg>
      <p className="fig-readout">
        <span className="fig-result">{say[kind](version)}</span>
        <button type="button" className="fig-button" onClick={ship} disabled={kind !== "idle"}>
          Ship a new version
        </button>
      </p>
    </div>
  );
}
